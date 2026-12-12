package main

import (
	_ "embed"
	"net/url"
	"os"
	"path/filepath"
	"runtime"
	"unsafe"

	webview "github.com/jchv/go-webview2"
	"golang.org/x/sys/windows"
)

//go:embed Penroom.html
var studio []byte

//go:embed NOTICE.txt
var notices []byte

func launch() error {
	root, err := os.UserCacheDir()
	if err != nil {
		return err
	}
	dir := filepath.Join(root, "Penroom", "Desktop")
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	if err := os.WriteFile(filepath.Join(dir, "NOTICE.txt"), notices, 0600); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(dir, "studio-*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	_, writeErr := tmp.Write(studio)
	closeErr := tmp.Close()
	if writeErr != nil {
		return writeErr
	}
	if closeErr != nil {
		return closeErr
	}
	page := filepath.Join(dir, "index.html")
	if err := os.Rename(tmp.Name(), page); err != nil {
		return err
	}
	window := webview.NewWithOptions(webview.WebViewOptions{
		DataPath:      filepath.Join(dir, "Profile"),
		AutoFocus:     true,
		WindowOptions: webview.WindowOptions{Title: "Penroom", Width: 1150, Height: 800, Center: true, IconId: 1},
	})
	if window == nil {
		return os.ErrInvalid
	}
	defer window.Destroy()
	address := url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(page)}
	window.Navigate(address.String())
	window.Run()
	return nil
}

func main() {
	runtime.LockOSThread()
	if err := launch(); err != nil {
		message, _ := windows.UTF16PtrFromString("Check that Microsoft Edge WebView2 Runtime is installed and local storage is writable.\n" + err.Error())
		title, _ := windows.UTF16PtrFromString("Penroom could not start")
		windows.NewLazySystemDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(message)), uintptr(unsafe.Pointer(title)), 16)
	}
}
