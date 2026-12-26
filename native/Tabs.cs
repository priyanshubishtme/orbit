using System;
using System.Drawing;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed partial class Orbit
{
#if !TEST
    FormWindowState priorState;
#endif
    bool expanded, desktopFull, theater;
    void ScreenMode()
    {
        Expand(desktopFull || theater || (shell.CoreWebView2 != null && shell.CoreWebView2.ContainsFullScreenElement));
        Post(new {op="workspace",full=desktopFull});
    }
    void ObserveDownloads(CoreWebView2 web)
    {
        web.IsDefaultDownloadDialogOpenChanged += (s,e) =>
            Post(new {op="downloadDialog",shown=web.IsDefaultDownloadDialogOpen});
        web.DownloadStarting += (s,e) => {
            var download = e.DownloadOperation;
            download.StateChanged += (sender,ev) => {
                if (download.State == CoreWebView2DownloadState.Completed)
                    Post(new {op="error",reason="Download complete · Open Downloads to view it."});
                else if (download.State == CoreWebView2DownloadState.Interrupted)
                    Post(new {op="error",reason="Download interrupted · " + download.InterruptReason});
            };
        };
    }
    void Downloads(CoreWebView2 web)
    {
        if (web.IsDefaultDownloadDialogOpen) web.CloseDefaultDownloadDialog();
        else web.OpenDefaultDownloadDialog();
    }
    void TrimTab(WebView2 view, bool visible)
    {
        if (view.CoreWebView2 == null) return;
        try {
            view.CoreWebView2.MemoryUsageTargetLevel=visible ?
                CoreWebView2MemoryUsageTargetLevel.Normal : CoreWebView2MemoryUsageTargetLevel.Low;
        }
        catch (NotImplementedException) { }
        catch (System.Runtime.InteropServices.COMException) { }
    }
    void Expand(bool next)
    {
        if (next == expanded) return;
        expanded = next;
#if TEST
        // Keep the test host outside the user's visible workspace.
        FormBorderStyle = next ? FormBorderStyle.None : FormBorderStyle.Sizable;
#else
        if(next) priorState = WindowState;
        WindowState = FormWindowState.Normal;
        FormBorderStyle = next ? FormBorderStyle.None : FormBorderStyle.Sizable;
        WindowState = next ? FormWindowState.Maximized : priorState;
#endif
    }

    LayoutInfo layout = new LayoutInfo();
    public class Rect { public int x {get;set;} public int y {get;set;} public int w {get;set;} public int h {get;set;} }
    public class LayoutInfo : Rect { public int id {get;set;} public string op {get;set;} public string url {get;set;} public string text {get;set;} public Rect[] holes {get;set;} public bool active {get;set;} public string[] hosts {get;set;} }
    // Fail closed until the trusted workspace sends its initial state.
    bool focusPolicyActive = true;
    readonly HashSet<string> focusHosts = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
    bool FocusWebsite(string text)
    {
        Uri uri;
        return !focusPolicyActive || (Website(text) && Uri.TryCreate(text,UriKind.Absolute,out uri) && focusHosts.Contains(uri.IdnHost));
    }

    void Arrange()
    {
        foreach (var item in tabs)
        {
            var view = item.Value;
            if (item.Key != layout.id || layout.w < 10 || layout.h < 10)
            {
                if(view.Visible) TrimTab(view,false);
                view.Visible = false;
                continue;
            }
            var area = Rectangle.Intersect(ClientRectangle, new Rectangle(layout.x,layout.y,layout.w,layout.h));
            if (area.IsEmpty) { view.Visible = false; continue; }
            view.Bounds = area;
            var region = new Region(view.ClientRectangle);
            if (layout.holes != null)
                foreach (var r in layout.holes)
                    region.Exclude(new Rectangle(r.x-area.X,r.y-area.Y,r.w,r.h));
            var old = view.Region;
            view.Region = region;
            if (old != null) old.Dispose();
            if(!view.Visible) TrimTab(view,true);
            view.Visible = true;
            view.BringToFront();
        }
    }

    async Task<WebView2> CreateTab(int id)
    {
        if (tabs.Count >= 24) throw new Exception("Close a tab before opening more sites.");
        var view = new WebView2 { Visible = false, AllowExternalDrop = false };
        tabs.Add(id, view);
        Controls.Add(view);
        try
        {
            await view.EnsureCoreWebView2Async(sites);
            if (view.IsDisposed) return null;
            var core = view.CoreWebView2;
            ObserveDownloads(core);
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsStatusBarEnabled = true;
            core.NavigationStarting += (s,e) => {
                if (!Website(e.Uri))
                {
                    e.Cancel = true;
                    Post(new { op = "error", reason = "Use an HTTPS website address." });
                }
                else if (!FocusWebsite(e.Uri)) {
                    e.Cancel = true;
                    Post(new {op="error",reason="This website is not in your Focus list."});
                }
                else Post(new { op = "loading", id });
            };
            core.NavigationCompleted += (s,e) => {
                State(id, view);
                if (!e.IsSuccess && e.WebErrorStatus != CoreWebView2WebErrorStatus.OperationCanceled)
                    Post(new {op="error",reason = "Website unavailable · " + e.WebErrorStatus});
            };
            core.HistoryChanged += (s,e) => State(id,view);
            core.SourceChanged += (s,e) => State(id,view);
            core.DocumentTitleChanged += (s,e) => State(id,view);
            core.NewWindowRequested += (s,e) => {
                e.Handled = true;
                if (e.IsUserInitiated) OpenInside(e.Uri);
            };
            core.LaunchingExternalUriScheme += (s,e) => e.Cancel = true;
            core.WindowCloseRequested += (s,e) => Post(new {op="closed",id});
            core.ContainsFullScreenElementChanged += (s,e) => Post(new {op="theater",id,active=core.ContainsFullScreenElement});
            view.Enter += (s,e) => Post(new {op="focus",id});
            view.KeyDown += (s,e) => {
                if (e.KeyCode == Keys.F11 || (expanded && e.KeyCode == Keys.Escape && !core.ContainsFullScreenElement))
                {
                    e.Handled = true;
                    Post(new {op="shortcut",key=e.KeyCode.ToString()});
                    return;
                }
                if (e.Alt && e.KeyCode == Keys.O)
                {
                    e.Handled = true;
                    shell.Focus();
                    Post(new {op="companion"});
                    return;
                }
                if (!e.Control || (e.KeyCode != Keys.L && e.KeyCode != Keys.W && e.KeyCode != Keys.T)) return;
                e.Handled = true;
                shell.Focus();
                Post(new {op="shortcut", key=e.KeyCode.ToString()});
            };
            Arrange();
            return view;
        }
        catch { tabs.Remove(id); view.Dispose(); throw; }
    }

    void State(int id, WebView2 view)
    {
        if (view.IsDisposed) return;
        var core = view.CoreWebView2;
        if (!Website(core.Source)) return;
        var title = core.DocumentTitle ?? "";
        Post(new { op="state",id,url=core.Source,title=title.Substring(0,Math.Min(title.Length,180)),
            back=core.CanGoBack,forward=core.CanGoForward,muted=core.IsMuted });
    }

    async void Receive(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (e.Source != Home || shell.CoreWebView2.Source != Home || closing) return;
        try
        {
            var msg = json.Deserialize<LayoutInfo>(e.WebMessageAsJson);
            if (saved != null && (msg.op == "saved" || msg.op == "failed"))
            { saved.TrySetResult(msg.op == "saved"); return; }
            if (msg.op == "layout") { layout = msg; Arrange(); return; }
            if (msg.op == "focusPolicy") {
                focusHosts.Clear();
                if(msg.hosts != null) foreach(var host in msg.hosts) {
                    Uri parsed;
                    if(host != null && host.Length <= 253 && Uri.TryCreate("https://"+host,UriKind.Absolute,out parsed)
                        && parsed.IdnHost.Equals(host,StringComparison.OrdinalIgnoreCase) && Website(parsed.AbsoluteUri))
                        focusHosts.Add(parsed.IdnHost);
                    if(focusHosts.Count >= 24) break;
                }
                focusPolicyActive=msg.active;
                return;
            }
            if (msg.op == "expand" || msg.op == "shrink") { theater=msg.op=="expand"; ScreenMode(); return; }
            if (msg.op == "desktopFull") { desktopFull = msg.id == 1; ScreenMode(); return; }
            if (msg.op == "minimize") { WindowState=FormWindowState.Minimized; return; }
            if (msg.op == "exitOrbit") { BeginInvoke(new Action(Close)); return; }
            if (msg.op == "downloads" && msg.id == 0) { Downloads(shell.CoreWebView2); return; }
            if (msg.op=="androidList" || msg.op=="androidLaunch" || msg.op=="androidTransfer" || msg.op=="androidInstall") {
                await Android(msg);
                return;
            }
            if (msg.id < 1) return;
            WebView2 view;
            if (!tabs.TryGetValue(msg.id, out view) && msg.op == "navigate" && Website(msg.url))
                view = await CreateTab(msg.id);
            if (view == null || view.IsDisposed) return;
            if (msg.op == "close") { tabs.Remove(msg.id); view.Dispose(); return; }
            var core = view.CoreWebView2;
            if (core == null) return;
            switch (msg.op)
            {
                case "downloads": Downloads(core); break;
                case "navigate":
                    if (Website(msg.url)) core.Navigate(msg.url);
                    else throw new Exception("Use an HTTPS website address.");
                    break;
                case "back": if (core.CanGoBack) core.GoBack(); break;
                case "forward": if (core.CanGoForward) core.GoForward(); break;
                case "reload": core.Reload(); break;
                case "stop": core.Stop(); State(msg.id,view); break;
                case "mute": case "unmute": core.IsMuted = msg.op == "mute"; State(msg.id,view); break;
                case "find":
                    if (String.IsNullOrWhiteSpace(msg.text) || msg.text.Length > 256)
                        throw new Exception("Choose a phrase up to 256 characters.");
                    var find = sites.CreateFindOptions();
                    find.FindTerm = msg.text;
                    find.ShouldHighlightAllMatches = true;
                    find.SuppressDefaultFindDialog = false;
                    await core.Find.StartAsync(find);
                    Post(new {op="matches",id=msg.id,count=core.Find.MatchCount});
                    break;
                case "findNext": core.Find.FindNext(); break;
                case "findPrevious": core.Find.FindPrevious(); break;
                case "findStop": core.Find.Stop(); break;
                case "activity":
                    // Return only a boolean to the workspace. No page contents or input values.
                    if (view.Visible && layout.id == msg.id)
                    {
                        string engaged = await core.ExecuteScriptAsync(
                            "Boolean(navigator.userActivation?.isActive || Array.from(document.querySelectorAll('video,audio')).some(v=>!v.paused&&!v.ended&&v.readyState>=2))");
                        if (!view.IsDisposed && layout.id == msg.id && engaged == "true")
                            Post(new {op="activity",id=msg.id});
                    }
                    break;
                case "up": case "down":
                    await core.ExecuteScriptAsync(msg.op=="up" ? "scrollBy(0,-innerHeight*.8)" : "scrollBy(0,innerHeight*.8)");
                    break;
                case "pause": case "play":
                    // Some sites keep hidden preload players ahead of the visible video.
                    string result = await core.ExecuteScriptAsync(msg.op=="pause" ?
                        "(()=>{const list=[...document.querySelectorAll('video,audio')];" +
                        "for(const v of list)if(!v.paused)v.pause();return list.length>0})()" :
                        "(()=>{const area=v=>v.clientWidth*v.clientHeight;" +
                        "const v=[...document.querySelectorAll('video,audio')].filter(v=>v.currentSrc||v.src||v.srcObject)" +
                        ".sort((a,b)=>area(b)-area(a)||b.readyState-a.readyState)[0];" +
                        "if(!v)return false;v.play().catch(()=>{});return true})()");
                    if (result != "true") Post(new {op="error",reason="No media found on this page."});
                    else if(msg.op=="play"){
                        await Task.Delay(1000);
                        if(!view.IsDisposed && layout.id==msg.id && await core.ExecuteScriptAsync(
                          "Array.from(document.querySelectorAll('video,audio')).some(v=>!v.paused)") != "true")
                          Post(new {op="error",reason="Playback did not start. Press Play on the page."});
                    }
                    break;
            }
        }
        catch (Exception ex) { if (!closing) Post(new {op="error", reason=ex.Message}); }
    }
}
