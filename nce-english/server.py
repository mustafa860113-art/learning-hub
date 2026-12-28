#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
新概念英语 · 沉浸学习台 —— 本地服务
功能：
  1) 静态文件服务（与 python -m http.server 一致）
  2) 网络语音合成接口（微软 Edge 神经网络语音，失败时自动降级到 Google / 百度）
     GET /tts?text=...&voice=en-GB-SoniaNeural&rate=-10%   -> audio/mpeg
     GET /tts/voices?lang=en                               -> JSON 音色列表
     GET /tts/ping                                         -> JSON 健康检查
用法： python server.py [端口]   （默认 8899）
"""
import os
import sys
import json
import base64
import hashlib
import asyncio
import urllib.parse
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = os.path.dirname(os.path.abspath(__file__))
CACHE_DIR = os.path.join(ROOT, '.tts_cache')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8899

os.makedirs(CACHE_DIR, exist_ok=True)

# 常用音色预设（微软 Edge 神经网络语音）
VOICE_PRESETS = [
    {'id': 'en-GB-SoniaNeural', 'label': '英式 · 女声 Sonia（推荐）', 'lang': 'en'},
    {'id': 'en-GB-RyanNeural', 'label': '英式 · 男声 Ryan', 'lang': 'en'},
    {'id': 'en-GB-LibbyNeural', 'label': '英式 · 女声 Libby', 'lang': 'en'},
    {'id': 'en-US-AriaNeural', 'label': '美式 · 女声 Aria', 'lang': 'en'},
    {'id': 'en-US-GuyNeural', 'label': '美式 · 男声 Guy', 'lang': 'en'},
    {'id': 'en-US-JennyNeural', 'label': '美式 · 女声 Jenny', 'lang': 'en'},
    {'id': 'en-AU-NatashaNeural', 'label': '澳式 · 女声 Natasha', 'lang': 'en'},
    {'id': 'zh-CN-XiaoxiaoNeural', 'label': '中文 · 女声 晓晓', 'lang': 'zh'},
    {'id': 'zh-CN-YunxiNeural', 'label': '中文 · 男声 云希', 'lang': 'zh'},
    {'id': 'zh-CN-YunyangNeural', 'label': '中文 · 播音 云扬', 'lang': 'zh'},
]

_lock = threading.Lock()
_voice_cache = {'en': None, 'zh': None}


def log(msg):
    print('[tts] ' + msg, flush=True)


def cache_path(text, voice, rate):
    h = hashlib.sha1(('%s|%s|%s' % (text, voice, rate)).encode('utf-8')).hexdigest()
    return os.path.join(CACHE_DIR, h + '.mp3')


async def _edge_synth(text, voice, rate):
    import edge_tts
    com = edge_tts.Communicate(text, voice, rate=rate)
    buf = bytearray()
    async for chunk in com.stream():
        if chunk.get('type') == 'audio':
            buf.extend(chunk['data'])
    return bytes(buf)


async def _edge_synth_timed(text, voice, rate):
    """返回 (音频, 词级时间戳[{t,d,w}])，t/d 单位为秒"""
    import edge_tts
    com = edge_tts.Communicate(text, voice, rate=rate, boundary='WordBoundary')
    buf = bytearray()
    words = []
    async for chunk in com.stream():
        if chunk.get('type') == 'audio':
            buf.extend(chunk['data'])
        elif chunk.get('type') == 'WordBoundary':
            words.append({
                't': round(chunk['offset'] / 1e7, 3),
                'd': round(chunk['duration'] / 1e7, 3),
                'w': chunk.get('text', '')
            })
    return bytes(buf), words


def synth_edge(text, voice, rate):
    """微软 Edge 神经网络语音；失败抛异常"""
    return asyncio.run(_edge_synth(text, voice, rate))


def synth_edge_timed(text, voice, rate):
    return asyncio.run(_edge_synth_timed(text, voice, rate))


def synth_google(text):
    import requests
    r = requests.get(
        'https://translate.google.com/translate_tts',
        params={'ie': 'UTF-8', 'q': text, 'tl': 'en', 'client': 'tw-ob'},
        headers={'User-Agent': 'Mozilla/5.0'}, timeout=20)
    r.raise_for_status()
    if not r.content or len(r.content) < 500:
        raise RuntimeError('google tts empty')
    return r.content


def synth_baidu(text):
    import requests
    r = requests.get(
        'https://fanyi.baidu.com/gettts',
        params={'lan': 'uk', 'text': text, 'spd': 5, 'source': 'web'},
        headers={'User-Agent': 'Mozilla/5.0'}, timeout=20)
    r.raise_for_status()
    if not r.content or len(r.content) < 500:
        raise RuntimeError('baidu tts empty')
    return r.content


def synth(text, voice, rate):
    """按 Edge → Google → 百度 顺序尝试，返回 (audio_bytes, engine)"""
    try:
        data = synth_edge(text, voice, rate)
        if data:
            return data, 'edge'
    except Exception as e:
        log('edge 失败：%r' % (e,))
    try:
        return synth_google(text), 'google'
    except Exception as e:
        log('google 失败：%r' % (e,))
    return synth_baidu(text), 'baidu'


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, fmt, *args):
        if os.environ.get('NCE_QUIET'):
            return
        super().log_message(fmt, *args)

    def _json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def _audio(self, data, engine):
        self.send_response(200)
        self.send_header('Content-Type', 'audio/mpeg')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'public, max-age=604800')
        self.send_header('X-TTS-Engine', engine)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        p = urllib.parse.urlparse(self.path)
        if p.path == '/tts/ping':
            return self._json({'ok': True, 'engine': 'edge+google+baidu'})
        if p.path == '/tts/voices':
            q = urllib.parse.parse_qs(p.query)
            lang = (q.get('lang', ['en'])[0] or 'en')[:2]
            return self._json({'ok': True, 'presets': [v for v in VOICE_PRESETS if v['lang'] == lang]})
        if p.path == '/tts':
            q = urllib.parse.parse_qs(p.query)
            text = (q.get('text', [''])[0] or '').strip()
            if not text:
                return self._json({'ok': False, 'error': 'empty text'}, 400)
            if len(text) > 2000:
                text = text[:2000]
            voice = (q.get('voice', ['en-GB-SoniaNeural'])[0] or 'en-GB-SoniaNeural')
            rate = (q.get('rate', ['-10%'])[0] or '-10%')
            if not rate.endswith('%'):
                rate = '-10%'
            want_json = (q.get('json', ['0'])[0] == '1')
            cp = cache_path(text, voice, rate)
            tp = cp[:-4] + '.json'

            def read_cache():
                with open(cp, 'rb') as f:
                    return f.read()

            if os.path.exists(cp) and os.path.getsize(cp) > 500:
                if not want_json:
                    return self._audio(read_cache(), 'cache')
                if os.path.exists(tp):
                    try:
                        with open(tp, 'r', encoding='utf-8') as f:
                            timings = json.load(f)
                        return self._json({'ok': True, 'engine': 'cache',
                                           'audio': base64.b64encode(read_cache()).decode('ascii'),
                                           'timings': timings})
                    except Exception:
                        pass

            if want_json:
                try:
                    data, words = synth_edge_timed(text, voice, rate)
                    engine = 'edge'
                except Exception as e:
                    log('带时间戳合成失败，降级：%r' % (e,))
                    try:
                        data, engine = synth(text, voice, rate)
                    except Exception as e2:
                        return self._json({'ok': False, 'error': str(e2)}, 502)
                    words = []
            else:
                try:
                    data, engine = synth(text, voice, rate)
                except Exception as e:
                    log('全部引擎失败：%r' % (e,))
                    return self._json({'ok': False, 'error': str(e)}, 502)
                words = None

            try:
                with open(cp, 'wb') as f:
                    f.write(data)
                if words is not None:
                    with open(tp, 'w', encoding='utf-8') as f:
                        json.dump(words, f, ensure_ascii=False)
            except Exception:
                pass

            if want_json:
                return self._json({'ok': True, 'engine': engine,
                                   'audio': base64.b64encode(data).decode('ascii'),
                                   'timings': words or []})
            return self._audio(data, engine)
        return super().do_GET()

    def do_HEAD(self):
        p = urllib.parse.urlparse(self.path)
        if p.path.startswith('/tts'):
            self.send_response(200)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            return
        return super().do_HEAD()


def main():
    httpd = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    log('服务已启动： http://127.0.0.1:%d/index.html' % PORT)
    log('语音接口：   http://127.0.0.1:%d/tts?text=Hello&voice=en-GB-SoniaNeural' % PORT)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
