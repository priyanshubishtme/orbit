using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net.Http;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyTitle("Orbit")]
[assembly: System.Reflection.AssemblyProduct("Orbit")]
[assembly: System.Reflection.AssemblyVersion("1.0.0.0")]

sealed partial class Orbit : Form
{
#if TEST
    static readonly int Port = int.Parse(Environment.GetEnvironmentVariable("ORBIT_TEST_PORT") ?? "4180");
    static readonly string Home = "http://127.0.0.1:" + Port + "/";
#else
    static readonly bool Packaged = File.Exists(Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"../../AppxManifest.xml")));
    static readonly int Port = Packaged ? AvailablePort() : 4180;
    static readonly string Home = "http://127.0.0.1:" + Port + "/";
    static int AvailablePort()
    {
        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        int port = ((IPEndPoint)listener.LocalEndpoint).Port;
        listener.Stop();
        return port;
    }
#endif
    readonly string root = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "../.."));
    readonly string profile;
    readonly WebView2 shell = new WebView2();
    readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 65536 };
    readonly Dictionary<int, WebView2> tabs = new Dictionary<int, WebView2>();
    CoreWebView2Environment sites;
    bool closing, waiting;
    Process packagedServer;

    [STAThread]
    static void Main(string[] args)
    {
        if (args.Length == 1 && args[0] == "--install-shortcuts")
        {
            dynamic shellLink = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
            foreach (var folder in new[] {Environment.SpecialFolder.Programs, Environment.SpecialFolder.DesktopDirectory})
            {
                string path = Environment.GetFolderPath(folder);
                if (!Directory.Exists(path)) continue;
                string file = Path.Combine(path,"Orbit.lnk");
                dynamic shortcut = shellLink.CreateShortcut(file);
                if (File.Exists(file) && !String.Equals(shortcut.TargetPath, Application.ExecutablePath, StringComparison.OrdinalIgnoreCase))
                {
                    Console.Error.WriteLine("Skipping existing shortcut " + file);
                    continue;
                }
                shortcut.TargetPath = Application.ExecutablePath;
                shortcut.WorkingDirectory = AppDomain.CurrentDomain.BaseDirectory;
                shortcut.IconLocation = Application.ExecutablePath + ",0";
                shortcut.Description = "Orbit study desktop";
                shortcut.Save();
                if (!File.Exists(file)) throw new IOException("Shortcut unavailable: "+file);
                Console.WriteLine(file);
            }
            return;
        }
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
#if TEST
        bool test = true;
#else
        bool test = false;
#endif
        string dir = test ? Path.Combine(Path.GetTempPath(), "OrbitTest-" + Guid.NewGuid())
            : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Orbit");
        bool first;
        using (var mutex = new Mutex(true, test ? Guid.NewGuid().ToString() : @"Local\OrbitDesktop", out first))
        {
            if (!first) { MessageBox.Show("Orbit is already open. Switch to its window with Alt+Tab.", "Orbit"); return; }
            Application.Run(new Orbit(dir));
        }
    }

    Orbit(string dir)
    {
        profile = dir;
        Text = "Orbit";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        MinimumSize = new Size(820, 580);
        Size = new Size(1400, 920);
        StartPosition = FormStartPosition.CenterScreen;
#if TEST
        ShowInTaskbar = false;
        StartPosition = FormStartPosition.Manual;
        Location = new Point(-2400, 20);
#else
        WindowState = FormWindowState.Maximized;
#endif
        BackColor = Color.FromArgb(17, 26, 54);
        shell.Dock = DockStyle.Fill;
        shell.DefaultBackgroundColor = BackColor;
        Controls.Add(shell);
        Shown += Start;
        FormClosing += ClosingWindow;
    }

    static async Task<bool> Ready()
    {
        try
        {
            using (var http = new HttpClient(new HttpClientHandler { AllowAutoRedirect = false, UseProxy = false }))
            {
                http.Timeout = TimeSpan.FromSeconds(2);
                return await http.GetStringAsync(Home + "vm/server.json") == "{\"available\":true}";
            }
        }
        catch { return false; }
    }

    Process Node(string args)
    {
        var info = new ProcessStartInfo(OrbitRuntime.Node(root), args) {
            UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = root
        };
        if (File.Exists(Path.Combine(root,"AppxManifest.xml")))
        {
            info.EnvironmentVariables["ORBIT_DATA"] = Path.Combine(profile,"StoreData");
            info.EnvironmentVariables["PORT"] = Port.ToString();
            if (args.Contains("--desktop-child")) info.RedirectStandardInput = true;
        }
        return Process.Start(info);
    }

    Task<CoreWebView2Environment> EnvironmentFor(string name)
    {
        var options = new CoreWebView2EnvironmentOptions();
#if TEST
        var port = int.Parse(Environment.GetEnvironmentVariable("ORBIT_TEST_" + name));
        options.AdditionalBrowserArguments = "--remote-debugging-port=" + port;
#endif
        return CoreWebView2Environment.CreateAsync(null, Path.Combine(profile, name), options);
    }

    async void Start(object sender, EventArgs args)
    {
        try
        {
            if (!File.Exists(Path.Combine(root, "dist/index.html")))
                throw new Exception("Run npm run build in the Orbit workspace first.");
#if !TEST
            if (Packaged)
            {
                packagedServer = Node("server.mjs --desktop-child");
                for (int i = 0; i < 40 && !packagedServer.HasExited && !await Ready(); i++) await Task.Delay(400);
                if (packagedServer.HasExited) throw new Exception("The packaged Orbit server stopped during startup.");
            }
            else if (!await Ready())
            {
                using (var launcher = Node("open-orbit.mjs"))
                    await Task.Run(() => launcher.WaitForExit(22000));
                if (!await Ready())
                {
                    using (var local = Node("server.mjs --sign-in"))
                        for (int i = 0; i < 24 && !local.HasExited && !await Ready(); i++) await Task.Delay(400);
                }
            }
#endif
            if (!await Ready()) throw new Exception("Start the Orbit server on port 4180 and try again.");
            var desktop = await EnvironmentFor("Workspace");
            sites = await EnvironmentFor("Sites");
            await shell.EnsureCoreWebView2Async(desktop);
            var core = shell.CoreWebView2;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.AreDefaultContextMenusEnabled = true;
            core.Settings.IsZoomControlEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            ObserveDownloads(core);
            core.WebMessageReceived += Receive;
            core.ContainsFullScreenElementChanged += (s,e) => ScreenMode();
            core.NavigationStarting += (s,e) => {
                if (e.Uri != Home) { e.Cancel = true; OpenInside(e.Uri); return; }
                theater=false;
                ClearTabs();
            };
            core.NewWindowRequested += (s,e) => { e.Handled = true; OpenInside(e.Uri); };
            core.LaunchingExternalUriScheme += (s,e) => e.Cancel = true;
            await core.AddScriptToExecuteOnDocumentCreatedAsync(
                "if(self===top && location.href==='" + Home + "') Object.defineProperties(window,{orbitDesktop:{value:true},orbitFrame:{value:true},orbitAndroid:{value:true},orbitFocusPolicy:{value:true}});");
            Activated += (s,e) => Post(new {op="foreground",active=true});
            Deactivate += (s,e) => Post(new {op="foreground",active=false});
#if TEST
            if (Environment.GetEnvironmentVariable("ORBIT_TEST_BROWSER") == "1")
                await core.AddScriptToExecuteOnDocumentCreatedAsync(
                    "if(self===top && location.href==='" + Home + "' && !localStorage.vira) localStorage.vira=JSON.stringify({engine:'Browser',ram:256})");
#endif
            core.Navigate(Home);
        }
        catch (Exception ex)
        {
            if (!IsDisposed) { MessageBox.Show(ex.Message, "Orbit startup"); closing = true; Close(); }
        }
    }

    static bool Website(string text)
    {
        Uri uri;
        return text != null && text.Length <= 8192 && Uri.TryCreate(text, UriKind.Absolute, out uri)
            && uri.Scheme == "https" && !uri.IsLoopback && uri.UserInfo == "" && uri.Host != "";
    }

    void Post(object data)
    {
        if (!closing && !shell.IsDisposed && shell.CoreWebView2.Source == Home)
            shell.CoreWebView2.PostWebMessageAsJson(json.Serialize(data));
    }

    void OpenInside(string url)
    {
        if (!Website(url)) Post(new { op = "error", reason = "Use an HTTPS website address." });
        else if (!FocusWebsite(url)) Post(new {op="error",reason="This website is not in your Focus list."});
        else Post(new { op = "popup", url });
    }

    void ClearTabs()
    {
        layout = new LayoutInfo();
        foreach (var view in new List<WebView2>(tabs.Values)) view.Dispose();
        tabs.Clear();
    }

    TaskCompletionSource<bool> saved;
    async void ClosingWindow(object sender, FormClosingEventArgs e)
    {
        if (closing || shell.CoreWebView2 == null) return;
        e.Cancel = true;
        if (waiting) return;
        waiting = true;
        try
        {
            if (await shell.CoreWebView2.ExecuteScriptAsync("document.querySelector('#Editor .panel')?.dirty === true") == "true"
                && MessageBox.Show("Discard unsaved Editor changes?", "Orbit", MessageBoxButtons.YesNo) != DialogResult.Yes) { waiting = false; return; }
            if (await shell.CoreWebView2.ExecuteScriptAsync("Boolean(window.orbitSave)") == "true")
            {
                saved = new TaskCompletionSource<bool>();
                await shell.CoreWebView2.ExecuteScriptAsync("window.orbitSave()");
                await Task.WhenAny(saved.Task, Task.Delay(5000));
                if ((!saved.Task.IsCompleted || !saved.Task.Result) && MessageBox.Show(
                    "Linux could not finish saving. Close anyway?", "Orbit", MessageBoxButtons.YesNo) != DialogResult.Yes)
                { waiting = false; return; }
            }
        }
        catch { }
        closing = true;
        ClearTabs();
        BeginInvoke(new Action(Close));
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        if (packagedServer != null)
        {
            try { packagedServer.StandardInput.Close(); } catch (InvalidOperationException) { }
            packagedServer.Dispose();
        }
        base.OnFormClosed(e);
    }
}
