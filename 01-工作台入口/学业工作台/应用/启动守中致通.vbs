Option Explicit

Dim fso, sh, base, verFile, ver, indexPath, stamp, url, d
Dim edge86, edge64, chrome1, chrome2, chrome3, browser
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")

base = fso.GetParentFolderName(WScript.ScriptFullName)
verFile = base & "\VERSION"
indexPath = base & "\index.html"

If Not fso.FileExists(indexPath) Then
    MsgBox "Entry not found: " & indexPath, 16, "Centered Flow"
    WScript.Quit 1
End If

ver = "local"
If fso.FileExists(verFile) Then
    Dim ts
    Set ts = fso.OpenTextFile(verFile, 1)
    ver = Trim(ts.ReadAll)
    ts.Close
End If

d = fso.GetFile(indexPath).DateLastModified
stamp = Year(d) & Right("0" & Month(d), 2) & Right("0" & Day(d), 2) & _
        Right("0" & Hour(d), 2) & Right("0" & Minute(d), 2) & Right("0" & Second(d), 2)

url = "file:///" & Replace(indexPath, "\", "/") & "?v=" & ver & "&t=" & stamp

If WScript.Arguments.Named.Exists("test") Then
    WScript.Echo url
    WScript.Quit 0
End If

edge86 = sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Microsoft\Edge\Application\msedge.exe"
edge64 = sh.ExpandEnvironmentStrings("%ProgramFiles%") & "\Microsoft\Edge\Application\msedge.exe"
chrome1 = sh.ExpandEnvironmentStrings("%ProgramFiles%") & "\Google\Chrome\Application\chrome.exe"
chrome2 = sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Google\Chrome\Application\chrome.exe"
chrome3 = sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\Google\Chrome\Application\chrome.exe"

browser = ""
If fso.FileExists(edge86) Then
    browser = edge86
ElseIf fso.FileExists(edge64) Then
    browser = edge64
ElseIf fso.FileExists(chrome1) Then
    browser = chrome1
ElseIf fso.FileExists(chrome2) Then
    browser = chrome2
ElseIf fso.FileExists(chrome3) Then
    browser = chrome3
End If

If browser <> "" Then
    sh.Run """" & browser & """ --new-window """ & url & """", 1, False
Else
    CreateObject("Shell.Application").ShellExecute url, "", "", "open", 1
End If
