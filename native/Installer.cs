using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows.Forms;

// The installer contains only source and developer runtimes. Linux guest
// binaries and WebView2 are downloaded and verified by the setup scripts.
sealed class OrbitInstaller : Form
{
    readonly Button install = new Button();
    readonly TextBox log = new TextBox();
    bool running;
    static string Quote(string value) { return "\"" + value.Replace("\"", "\\\"") + "\""; }

    [STAThread]
    static void Main(string[] args)
    {
#if TEST
        if ((args.Length == 2 || args.Length == 3) && args[0] == "--test") {
            string testLog = args[1] + ".test.log";
            object logLock = new object();
            try { Environment.Exit(Run(args[1], args.Length == 3 ? args[2] : null, true, s => { lock (logLock) File.AppendAllText(testLog, s + Environment.NewLine); })); }
            catch (Exception ex) { File.AppendAllText(testLog, ex.Message + Environment.NewLine); Environment.Exit(1); }
        }
#endif
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new OrbitInstaller());
    }
    OrbitInstaller()
    {
        Text = "Orbit setup"; StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(620, 470); MinimumSize = new Size(520, 400);
        var heading = new Label { Text = "Set up Orbit", Font = new Font("Segoe UI", 21, FontStyle.Bold), AutoSize = true, Location = new Point(22, 18) };
        var description = new Label { Text = "Installs Orbit for this Windows user. Internet is required to download Linux, WebView2 if missing, and app dependencies. Close Orbit before an update.", AutoSize = false, Location = new Point(24, 70), Size = new Size(570, 48), Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right };
        install.Text = "Install or update"; install.Location = new Point(24, 126); install.Size = new Size(155, 38);
        log.Multiline = true; log.ReadOnly = true; log.ScrollBars = ScrollBars.Vertical; log.Location = new Point(24, 180); log.Size = new Size(572, 260); log.Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right;
        Controls.AddRange(new Control[] { heading, description, install, log });
        FormClosing += (sender, e) => { if (running) { e.Cancel = true; MessageBox.Show("Wait for setup to finish before closing this window.", "Orbit setup"); } };
        install.Click += async (sender, e) => {
            running = true; install.Enabled = false; log.Clear();
            var target = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Orbit");
            try {
                int code = await Task.Run(() => Run(target, null, false, Append));
                Append(code == 0 ? "Setup complete. Open Orbit from Start." : "Setup stopped. Read the message above; your previous installation was retained.");
            } catch (Exception ex) { Append("Setup stopped: " + ex.Message); }
            running = false; install.Enabled = true;
        };
    }
    void Append(string line)
    {
        if (IsDisposed) return;
        if (InvokeRequired) { BeginInvoke(new Action<string>(Append), line); return; }
        log.AppendText(line + Environment.NewLine);
    }
    static int Run(string target, string seed, bool test, Action<string> output)
    {
        string temp = Path.Combine(Path.GetTempPath(), "OrbitSetup-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(temp);
        try {
            foreach (string name in new [] { "one-click.ps1", "source.zip", "source.sha256", "node.zip", "python.zip", "seven.exe", "seven-source.7z" }) {
                using (var input = Assembly.GetExecutingAssembly().GetManifestResourceStream("Orbit." + name)) {
                    if (input == null) throw new Exception("Missing installer payload: " + name);
                    using (var file = File.Create(Path.Combine(temp, name))) input.CopyTo(file);
                }
            }
            string script = Path.Combine(temp, "one-click.ps1");
            string arguments = "-NoProfile -ExecutionPolicy Bypass -File " + Quote(script) +
                " -Target " + Quote(target) + " -SourceArchive " + Quote(Path.Combine(temp,"source.zip")) +
                " -SourceSha256 " + Quote(File.ReadAllText(Path.Combine(temp,"source.sha256")).Trim()) +
                " -NodeArchive " + Quote(Path.Combine(temp,"node.zip")) + " -PythonArchive " + Quote(Path.Combine(temp,"python.zip")) +
                " -SevenArchive " + Quote(Path.Combine(temp,"seven.exe")) + " -SevenSourceArchive " + Quote(Path.Combine(temp,"seven-source.7z"));
#if TEST
            if (test) arguments += " -NoShortcuts -AllowActiveServerForTest" + (String.IsNullOrEmpty(seed) ? "" : " -TestSeed " + Quote(seed));
#endif
            var info = new ProcessStartInfo(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "WindowsPowerShell/v1.0/powershell.exe"), arguments) {
                UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true
            };
            string systemModules = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "WindowsPowerShell/v1.0/Modules");
            info.EnvironmentVariables["PSModulePath"] = systemModules + ";" + (Environment.GetEnvironmentVariable("PSModulePath") ?? "");
            using (var process = new Process { StartInfo = info }) {
                process.OutputDataReceived += (s,e) => { if (e.Data != null) output(e.Data); };
                process.ErrorDataReceived += (s,e) => { if (e.Data != null) output(e.Data); };
                process.Start(); process.BeginOutputReadLine(); process.BeginErrorReadLine();
                process.WaitForExit(); process.WaitForExit(); return process.ExitCode;
            }
        } finally {
            string tempRoot = Path.GetFullPath(Path.GetTempPath()).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            if (Path.GetFullPath(temp).StartsWith(tempRoot, StringComparison.OrdinalIgnoreCase) && Path.GetFileName(temp).StartsWith("OrbitSetup-", StringComparison.Ordinal))
                try { Directory.Delete(temp, true); } catch (IOException) {} catch (UnauthorizedAccessException) {}
        }
    }
}
