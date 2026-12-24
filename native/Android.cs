using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;

// Only the workspace origin may call this bridge. Never route commands or
// file paths from web tabs. Restrict targets to local emulator serials.
sealed partial class Orbit
{
    static readonly Regex AvdName = new Regex(@"\A[A-Za-z0-9][A-Za-z0-9_.-]{0,99}\z");
    static readonly Regex LocalDevice = new Regex(@"\Aemulator-[0-9]{4,5}\z");
    static string SdkDirectory()
    {
        string[] candidates = {
            Environment.GetEnvironmentVariable("ANDROID_HOME"),
            Environment.GetEnvironmentVariable("ANDROID_SDK_ROOT"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Android","Sdk")
        };
        return candidates.FirstOrDefault(p => !String.IsNullOrWhiteSpace(p)
            && Path.IsPathRooted(p) && !p.StartsWith(@"\\")
            && File.Exists(Path.Combine(p,"emulator","emulator.exe"))
            && File.Exists(Path.Combine(p,"platform-tools","adb.exe")));
    }

    static async Task<string> SdkOutput(string program,string args,int timeout)
    {
        using(var process=Process.Start(new ProcessStartInfo(program,args) {
            UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true
        }))
        {
            var output=process.StandardOutput.ReadToEndAsync();
            var errors=process.StandardError.ReadToEndAsync();
            if(!await Task.Run(()=>process.WaitForExit(timeout))) {
                try { process.Kill(); } catch (InvalidOperationException) {}
                throw new Exception("Android tools timed out. Check Device Manager and try again.");
            }
            var text=(await output).Trim();
            var error=(await errors).Trim();
            if(process.ExitCode!=0) throw new Exception("Android tools failed. "+(error.Length>0?error:text).Split('\n').Last());
            return text;
        }
    }

    static string[] Devices(string list)
    {
        return list.Split('\n').Select(line => line.Trim().Split('\t'))
            .Where(fields=>fields.Length==2 && LocalDevice.IsMatch(fields[0]) && fields[1]=="device")
            .Select(fields=>fields[0]).ToArray();
    }

    static string[] Profiles(string list)
    {
        return list.Split('\n').Select(x=>x.Trim()).Where(x=>AvdName.IsMatch(x)).ToArray();
    }

    bool androidBusy;
    async Task Android(LayoutInfo msg)
    {
        if(androidBusy) return;
        androidBusy=true;
        try {
            var sdk=SdkDirectory();
            if(sdk==null) { Post(new {op="android",available=false});return; }
            var emulator=Path.Combine(sdk,"emulator","emulator.exe");
            var adb=Path.Combine(sdk,"platform-tools","adb.exe");
            var profiles=Profiles(await SdkOutput(emulator,"-list-avds",15000));
            var devices=Devices(await SdkOutput(adb,"devices",15000));
            var message="";
            if(msg.op=="androidLaunch") {
                if (!profiles.Contains(msg.text)) throw new Exception("Refresh and select an existing virtual phone.");
                using(var app=Process.Start(new ProcessStartInfo(emulator,"-avd "+msg.text) {UseShellExecute=false,CreateNoWindow=true})) {
                    var early=await Task.Run(()=>app.WaitForExit(1300));
                    if(early) throw new Exception("The emulator exited. Check virtualization, disk space and Device Manager.");
                }
                message="Launching "+msg.text+". When the home screen appears, refresh devices.";
            }
            if(msg.op=="androidInstall" || msg.op=="androidTransfer") {
                if (!devices.Contains(msg.text)) throw new Exception("Refresh and select a running emulator.");
                bool install=msg.op=="androidInstall";
                using(var picker=new OpenFileDialog {
                    Filter=install?"Android application (*.apk)|*.apk":"Study files (*.*)|*.*",
                    Title=install?"Choose a trusted Android APK":"Copy to the phone’s Downloads folder",
                    CheckFileExists=true,Multiselect=false,RestoreDirectory=true
                }) {
                    if(picker.ShowDialog(this)==DialogResult.OK) {
                        var file=picker.FileName;
                        if (install && !String.Equals(Path.GetExtension(file),".apk",StringComparison.OrdinalIgnoreCase))
                            throw new Exception("Select an Android .apk file.");
                        var action=install?"Install":"Copy";
                        if (MessageBox.Show(this,action+" "+Path.GetFileName(file)+" on "+msg.text+"?",
                            "Orbit · Android",MessageBoxButtons.OKCancel)==DialogResult.OK) {
                            string dest=Regex.Replace(Path.GetFileName(file),@"[^A-Za-z0-9_.-]","_");
                            string operation=install ? "install \""+file+"\"" :
                                "push \""+file+"\" /sdcard/Download/orbit-"+DateTime.UtcNow.Ticks+"-"+dest;
                            string result=await SdkOutput(adb,"-s "+msg.text+" "+operation,180000);
                            if(install&&!result.Contains("Success"))throw new Exception("Android could not confirm the install.");
                            message=install?"Installed. Open the phone’s app drawer.":"Copied to Android Downloads.";
                        }
                    }
                }
            }
            Post(new {op="android",available=true,profiles,devices,message});
        } catch(Exception ex) { Post(new {op="android",error=ex.Message}); }
        finally { androidBusy=false; }
    }
}
