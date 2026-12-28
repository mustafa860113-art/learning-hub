' ============================================================
'  新概念英语 · 沉浸学习台 —— 桌面图标启动器（静默）
'  作用：本地服务未运行则自动启动，然后用 Edge 打开学习台
' ============================================================
Option Explicit
Dim sh, url, py, dir, cmd, out, edge, i

Set sh = CreateObject("WScript.Shell")
url = "http://127.0.0.1:8899/index.html"
py  = "D:\AI_Space\workbuddy-env\python-venv\Scripts\python.exe"
dir = "D:\新概念英语学习网页"

' 1) 检查端口是否已在监听
cmd = "cmd /c netstat -ano | findstr ""127.0.0.1:8899"" | findstr ""LISTENING"""
out = sh.Exec(cmd).Output

If Len(Trim(out)) = 0 Then
    ' 2) 服务未运行 -> 隐藏窗口启动本地服务
    sh.Run """" & py & """ """ & dir & "\server.py"" 8899", 0, False
    ' 等待服务就绪（最多 ~10 秒）
    For i = 1 To 20
        WScript.Sleep 500
        out = sh.Exec(cmd).Output
        If Len(Trim(out)) > 0 Then Exit For
    Next
End If

' 3) 用 Edge 打开
edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
If Not sh.FileExists(edge) Then
    sh.Run """" & url & """", 1, False
Else
    sh.Run """" & edge & """ """ & url & """", 1, False
End If
