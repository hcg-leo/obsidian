import ctypes
import gzip
import json
import os
import subprocess
import sys
import time
from ctypes import wintypes

RNOTE = "C:/Program Files/Rnote/bin/rnote.exe"
path = os.path.abspath(sys.argv[1])
name = os.path.splitext(os.path.basename(path))[0]
user, kernel = ctypes.windll.user32, ctypes.windll.kernel32
user.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))

window = user.FindWindowW(None, f"{name} - Rnote")
if window:
    rect, maximised = wintypes.RECT(), user.IsZoomed(window)
    user.GetWindowRect(window, ctypes.byref(rect))
    pid = ctypes.c_ulong()
    user.GetWindowThreadProcessId(window, ctypes.byref(pid))
    process = kernel.OpenProcess(0x100000, False, pid)
    user.PostMessageW(window, 0x10, 0, 0)
    end = time.time() + 10
    while user.IsWindow(window):
        if time.time() > end:
            sys.exit("not cleared: rnote is asking about unsaved work, answer it and try again")
        time.sleep(0.1)
    kernel.WaitForSingleObject(process, 3000)
    kernel.CloseHandle(process)

doc = json.loads(gzip.decompress(open(path, "rb").read()))
page = doc["data"]["engine_snapshot"]
page["stroke_components"] = page["chrono_components"] = [{"value": None, "version": 0}]
page["document"]["config"]["format"]["show_origin_indicator"] = True
page["camera"]["offset"] = [-n / 4 for n in page["camera"]["size"]]
data = gzip.compress(json.dumps(doc).encode())
with open(path, "wb") as f:
    f.write(data)
if window:
    subprocess.Popen([RNOTE, path])
    end = time.time() + 10
    while not user.IsWindowVisible(window := user.FindWindowW(None, f"{name} - Rnote")) and time.time() < end:
        time.sleep(0.1)
    if window:
        time.sleep(0.5)
        user.ShowWindow(window, 9)
        for _ in range(2):
            user.SetWindowPos(window, None, rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top, 0x14)
        if maximised:
            user.ShowWindow(window, 3)
print("cleared")
