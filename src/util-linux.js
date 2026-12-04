// util-linux: lsblk, lscpu, lsusb, lspci, last, mount, umount, blkid and dmesg for Windows, in JScript, on jslib.
var PKG = "util-linux", VERSION = "0.2.1";

function table(rows, right) {
  var w = [], i, j, r = [];
  for (i = 0; i < rows.length; i++) for (j = 0; j < rows[i].length; j++) w[j] = Math.max(w[j] || 0, ("" + rows[i][j]).length);
  for (i = 0; i < rows.length; i++) {
    var line = [];
    for (j = 0; j < rows[i].length; j++) { var v = "" + rows[i][j]; line.push(j == rows[i].length - 1 ? v : right && right[j] ? padL(v, w[j]) : padR(v, w[j])); }
    r.push(line.join(" ").replace(/\s+$/, ""));
  }
  return r.join("\r\n") + (r.length ? "\r\n" : "");
}
function sz(n, bytes) { return bytes ? "" + n : human(n).replace(/^([0-9]+)([KMGTPE])$/, "$1$2").replace(/([0-9.]+)([KMGTPE])/, "$1$2"); }
function q(s) { return "\"" + s + "\""; }

// ---------- lsblk ----------
function disks() {
  var r = [], d = wmiQuery("SELECT Index,Model,Size,MediaType,InterfaceType,SerialNumber,Partitions FROM Win32_DiskDrive"), i, j;
  for (i = 0; i < d.length; i++) {
    var disk = { name: "disk" + d[i].Index, index: d[i].Index, size: parseFloat(d[i].Size || 0), model: trim(d[i].Model || ""), rm: /removable|external/i.test(d[i].MediaType || "") || d[i].InterfaceType == "USB" ? 1 : 0,
                 tran: (d[i].InterfaceType || "").toLowerCase(), serial: trim(d[i].SerialNumber || ""), parts: [] };
    var p = wmiQuery("SELECT DeviceID,Index,Size,Type,BootPartition FROM Win32_DiskPartition WHERE DiskIndex=" + d[i].Index);
    p.sort(function (a, b) { return a.Index - b.Index; });
    for (j = 0; j < p.length; j++) {
      var part = { name: disk.name + "p" + (p[j].Index + 1), index: p[j].Index, size: parseFloat(p[j].Size || 0), ptype: p[j].Type || "", mounts: [], fs: "", label: "", uuid: "" };
      var ld = wmiQuery("ASSOCIATORS OF {Win32_DiskPartition.DeviceID='" + p[j].DeviceID + "'} WHERE AssocClass=Win32_LogicalDiskToPartition");
      for (var k = 0; k < ld.length; k++) { part.mounts.push(ld[k].DeviceID + "\\"); part.fs = ld[k].FileSystem || ""; part.label = ld[k].VolumeName || ""; part.uuid = ld[k].VolumeSerialNumber ? ld[k].VolumeSerialNumber.replace(/^(....)(....)$/, "$1-$2") : ""; }
      disk.parts.push(part);
    }
    r.push(disk);
  }
  r.sort(function (a, b) { return a.index - b.index; });
  return r;
}
function lsblk(args) {
  var g = getopt(args, { short: "abdfJlmnpSo:i", long: { "all": ["a", 0], "bytes": ["b", 0], "nodeps": ["d", 0], "fs": ["f", 0], "json": ["J", 0], "list": ["l", 0],
    "noheadings": ["n", 0], "output": ["o", 1], "ascii": ["i", 0], "scsi": ["S", 0], "help": ["help", 0], "version": ["version", 0] } });
  var bytes = false, nodeps = false, fs = false, json = false, list = false, noHead = false, cols = null, i;
  for (i = 0; i < g.o.length; i++) {
    var k = g.o[i][0], v = g.o[i][1];
    if (k == "b") bytes = true; else if (k == "d" || k == "S") nodeps = true; else if (k == "f") fs = true; else if (k == "J") json = true; else if (k == "l") list = true;
    else if (k == "n") noHead = true; else if (k == "o") cols = v.toUpperCase().split(",");
    else if (k == "help") printHelp([
      "Usage: lsblk [options] [disk...]",
      "List information about disks and their partitions.",
      "",
      "  -b, --bytes        print SIZE in bytes rather than in human readable format",
      "  -d, --nodeps       don't print partitions",
      "  -f, --fs           output info about filesystems",
      "  -J, --json         use JSON output format",
      "  -l, --list         use list format output",
      "  -n, --noheadings   don't print headings",
      "  -o, --output LIST  output columns: NAME SIZE TYPE MOUNTPOINTS RM RO FSTYPE LABEL UUID MODEL SERIAL TRAN",
      "",
      "Disks are named disk0, disk1, ...; partitions disk0p1, disk0p2, ... The tree is drawn in ASCII."]);
    else if (k == "version") printVersion();
  }
  if (!cols) cols = fs ? ["NAME", "FSTYPE", "LABEL", "UUID", "MOUNTPOINTS"] : ["NAME", "MAJ:MIN", "RM", "SIZE", "RO", "TYPE", "MOUNTPOINTS"];
  var ds = disks(), rows = [], objs = [];
  function val(c, x, isDisk, disk) {
    switch (c) {
      case "NAME": return x.name; case "KNAME": return x.name; case "MAJ:MIN": return isDisk ? disk.index + ":0" : disk.index + ":" + (x.index + 1);
      case "RM": return "" + disk.rm; case "RO": return "0"; case "SIZE": return sz(x.size, bytes); case "TYPE": return isDisk ? "disk" : "part";
      case "MOUNTPOINT": case "MOUNTPOINTS": return isDisk ? "" : x.mounts.join(",");
      case "FSTYPE": return isDisk ? "" : x.fs.toLowerCase(); case "LABEL": return isDisk ? "" : x.label; case "UUID": return isDisk ? "" : x.uuid;
      case "MODEL": return isDisk ? x.model : ""; case "SERIAL": return isDisk ? x.serial : ""; case "TRAN": return isDisk ? x.tran : "";
      case "PARTTYPENAME": return isDisk ? "" : x.ptype;
    }
    warn("unknown column: " + c); Quit(1);
  }
  var wanted = g.rest.length ? g.rest : null;
  for (i = 0; i < ds.length; i++) {
    var d = ds[i];
    if (wanted && !has(wanted, d.name)) continue;
    var r = [], o = {};
    for (var c = 0; c < cols.length; c++) { r.push(val(cols[c], d, true, d)); o[cols[c].toLowerCase()] = r[c]; }
    rows.push(r); o.children = [];
    if (!nodeps) for (var j = 0; j < d.parts.length; j++) {
      var pr = [], po = {};
      for (c = 0; c < cols.length; c++) {
        var v2 = val(cols[c], d.parts[j], false, d);
        po[cols[c].toLowerCase()] = v2;
        if (cols[c] == "NAME" && !list) v2 = (j == d.parts.length - 1 ? "`-" : "|-") + v2;
        pr.push(v2);
      }
      rows.push(pr); o.children.push(po);
    }
    objs.push(o);
  }
  if (json) {
    var js = [];
    for (i = 0; i < objs.length; i++) {
      var f = []; for (var key in objs[i]) if (key != "children") f.push("\"" + key + "\": \"" + objs[i][key] + "\"");
      var ch = [];
      for (var n = 0; n < objs[i].children.length; n++) { var f2 = []; for (var k2 in objs[i].children[n]) f2.push("\"" + k2 + "\": \"" + objs[i].children[n][k2] + "\""); ch.push("            {" + f2.join(", ") + "}"); }
      js.push("      {" + f.join(", ") + (ch.length ? ",\r\n         \"children\": [\r\n" + ch.join(",\r\n") + "\r\n         ]" : "") + "}");
    }
    out("{\r\n   \"blockdevices\": [\r\n" + js.join(",\r\n") + "\r\n   ]\r\n}\r\n");
    return 0;
  }
  var right = {}; for (i = 0; i < cols.length; i++) if (cols[i] == "SIZE" || cols[i] == "RM" || cols[i] == "RO" || cols[i] == "MAJ:MIN") right[i] = true;
  if (!noHead) rows.unshift(cols);
  out(nameBytes(table(rows, right)));
  return 0;
}

// ---------- lscpu ----------
function lscpu(args) {
  var g = getopt(args, { short: "eJp", long: { "json": ["J", 0], "help": ["help", 0], "version": ["version", 0] } });
  var json = false, i;
  for (i = 0; i < g.o.length; i++) {
    var k = g.o[i][0];
    if (k == "J") json = true;
    else if (k == "help") printHelp(["Usage: lscpu [options]", "Display information about the CPU architecture.", "", "  -J, --json   use JSON for the default output format"]);
    else if (k == "version") printVersion();
  }
  var p = wmiQuery("SELECT * FROM Win32_Processor"), cs = wmiQuery("SELECT NumberOfLogicalProcessors FROM Win32_ComputerSystem")[0], c = p[0];
  var arch = { 0: "i686", 5: "armv7l", 6: "ia64", 9: "x86_64", 12: "aarch64" }[c.Architecture] || "unknown";
  var cores = 0, threads = 0; for (i = 0; i < p.length; i++) { cores += c.NumberOfCores; threads += p[i].NumberOfLogicalProcessors; }
  var L = [
    ["Architecture", arch], ["CPU op-mode(s)", arch == "x86_64" ? "32-bit, 64-bit" : arch == "aarch64" ? "32-bit, 64-bit" : "32-bit"], ["Byte Order", "Little Endian"],
    ["Address sizes", c.AddressWidth + " bits virtual"], ["CPU(s)", "" + (cs.NumberOfLogicalProcessors || threads)], ["On-line CPU(s) list", "0-" + ((cs.NumberOfLogicalProcessors || threads) - 1)],
    ["Vendor ID", trim(c.Manufacturer || "")], ["Model name", trim(c.Name || "")],
    ["Thread(s) per core", "" + Math.round(threads / Math.max(1, cores))], ["Core(s) per socket", "" + c.NumberOfCores], ["Socket(s)", "" + p.length],
    ["Stepping", "" + (c.Stepping || "-")], ["CPU max MHz", (c.MaxClockSpeed || 0).toFixed(4)], ["CPU MHz", (c.CurrentClockSpeed || 0).toFixed(4)],
    ["Virtualization", c.VirtualizationFirmwareEnabled ? (/intel/i.test(c.Manufacturer) ? "VT-x" : "AMD-V") : "-"],
    ["L2 cache", c.L2CacheSize ? human(c.L2CacheSize * 1024).replace(/K$/, " KiB").replace(/M$/, " MiB") : "-"],
    ["L3 cache", c.L3CacheSize ? human(c.L3CacheSize * 1024).replace(/K$/, " KiB").replace(/M$/, " MiB") : "-"]
  ];
  if (json) { var j = []; for (i = 0; i < L.length; i++) j.push("      {\"field\": \"" + L[i][0] + ":\", \"data\": \"" + L[i][1].replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\"}"); out("{\r\n   \"lscpu\": [\r\n" + j.join(",\r\n") + "\r\n   ]\r\n}\r\n"); return 0; }
  for (i = 0; i < L.length; i++) out(padR(L[i][0] + ":", 33) + " " + L[i][1] + "\r\n");
  return 0;
}

// ---------- lsusb, lspci ----------
function lsusb(args) {
  var g = getopt(args, { short: "tvd:s:", long: { "tree": ["t", 0], "verbose": ["v", 0], "help": ["help", 0], "version": ["version", 0] } });
  var filt = null, i;
  for (i = 0; i < g.o.length; i++) {
    var k = g.o[i][0], v = g.o[i][1];
    if (k == "d") filt = v.toLowerCase();
    else if (k == "help") printHelp(["Usage: lsusb [options]", "List USB devices", "", "  -d vendor:[product]   show only devices with the specified vendor and product ID numbers",
      "", "Bus numbers are not known to Windows here; every device shows on bus 001 in the order Windows lists them."]);
    else if (k == "version") printVersion();
  }
  var d = wmiQuery("SELECT DeviceID,Name,Manufacturer,Status FROM Win32_PnPEntity WHERE DeviceID LIKE 'USB\\\\VID%'"), rows = [], seen = {};
  for (i = 0; i < d.length; i++) {
    var m = /VID_([0-9A-F]{4})&PID_([0-9A-F]{4})/i.exec(d[i].DeviceID);
    if (!m || /&MI_/i.test(d[i].DeviceID)) continue;
    var id = (m[1] + ":" + m[2]).toLowerCase();
    if (filt && id.indexOf(filt.replace(/:$/, "")) != 0) continue;
    if (seen[d[i].DeviceID]) continue; seen[d[i].DeviceID] = 1;
    rows.push({ id: id, name: trim(d[i].Name || ""), man: trim(d[i].Manufacturer || "") });
  }
  rows.sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
  for (i = 0; i < rows.length; i++) out(nameBytes("Bus 001 Device " + pad0(i + 1, 3) + ": ID " + rows[i].id + " " + (rows[i].man && !/^\(/.test(rows[i].man) ? rows[i].man + " " : "") + rows[i].name) + "\r\n");
  return filt && !rows.length ? 1 : 0;
}
function lspci(args) {
  var g = getopt(args, { short: "nkvmD", long: { "help": ["help", 0], "version": ["version", 0] } });
  var numeric = 0, kern = false, mach = false, i;
  for (i = 0; i < g.o.length; i++) {
    var k = g.o[i][0];
    if (k == "n") numeric++; else if (k == "k") kern = true; else if (k == "m") mach = true;
    else if (k == "help") printHelp(["Usage: lspci [options]", "List PCI devices", "", "  -n    show numeric ID's (-nn: both textual and numeric)", "  -k    show the kernel driver (the Windows service) of each device", "  -m    produce machine-readable output"]);
    else if (k == "version") printVersion();
  }
  var d = wmiQuery("SELECT DeviceID,DeviceName,DeviceClass,Location,Manufacturer,DriverName FROM Win32_PnPSignedDriver WHERE DeviceID LIKE 'PCI\\\\%'"), rows = [];
  for (i = 0; i < d.length; i++) {
    var m = /VEN_([0-9A-F]{4})&DEV_([0-9A-F]{4})(?:&SUBSYS_([0-9A-F]{8}))?(?:&REV_([0-9A-F]{2}))?/i.exec(d[i].DeviceID || ""), loc = /PCI bus (\d+), device (\d+), function (\d+)/.exec(d[i].Location || "");
    if (!m) continue;
    var slot = loc ? pad0((+loc[1]).toString(16), 2) + ":" + pad0((+loc[2]).toString(16), 2) + "." + (+loc[3]).toString(16) : "??:??.?";
    rows.push({ slot: slot, cls: trim(d[i].DeviceClass || "Device"), name: trim(d[i].DeviceName || ""), man: trim(d[i].Manufacturer || ""), ven: m[1].toLowerCase(), dev: m[2].toLowerCase(),
                rev: m[4] ? m[4].toLowerCase() : "", drv: d[i].DriverName || "" });
  }
  rows.sort(function (a, b) { return a.slot < b.slot ? -1 : a.slot > b.slot ? 1 : 0; });
  for (i = 0; i < rows.length; i++) {
    var r = rows[i], text;
    if (mach) text = r.slot + " \"" + r.cls + "\" \"" + r.man + "\" \"" + r.name + "\"" + (r.rev ? " -r" + r.rev : "");
    else if (numeric == 1) text = r.slot + " " + r.cls + ": " + r.ven + ":" + r.dev + (r.rev ? " (rev " + r.rev + ")" : "");
    else text = r.slot + " " + r.cls + ": " + r.name + (numeric > 1 ? " [" + r.ven + ":" + r.dev + "]" : "") + (r.rev ? " (rev " + r.rev + ")" : "");
    out(nameBytes(text) + "\r\n");
    if (kern && r.drv) out("\tKernel driver in use: " + nameBytes(r.drv.replace(/\.sys$/i, "")) + "\r\n");
  }
  return 0;
}

// ---------- event log ----------
// events of a log as objects, through wevtutil RenderedXml in UTF-16
function events(log, xpath, count, newestFirst) {
  var rf = tempPath(".xml"), q = "\"%SystemRoot%\\System32\\wevtutil.exe\" qe " + log + " \"/q:" + xpath + "\" /f:RenderedXml /uni:true" + (newestFirst ? " /rd:true" : "") + (count ? " /c:" + count : "");
  run(q + " >\"" + rf + "\" 2>NUL");
  var t = readText(rf, "unicode"), r = [], re = /<Event[ >][\s\S]*?<\/Event>/g, m;
  try { fso.DeleteFile(rf, true); } catch (e) {}
  function f(x, rx) { var k = rx.exec(x); return k ? k[1] : ""; }
  while ((m = re.exec(t)) != null) {
    var x = m[0], ts = f(x, /SystemTime='([^']*)'/), mm = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?/.exec(ts);
    if (!mm) continue;
    var frac = ((mm[7] || "") + "000000").substr(0, 6);
    var data = {}, dr = /<Data Name='([^']*)'>([^<]*)<\/Data>/g, dm;
    while ((dm = dr.exec(x)) != null) data[dm[1]] = dm[2];
    r.push({ ms: Date.UTC(+mm[1], +mm[2] - 1, +mm[3], +mm[4], +mm[5], +mm[6]) + parseInt(frac, 10) / 1000, us: parseInt(frac, 10) % 1000,
             src: f(x, /<Provider Name='([^']*)'/), id: +f(x, /<EventID[^>]*>(\d+)</), level: +f(x, /<Level>(\d+)</), sid: f(x, /<Security UserID='([^']*)'/),
             msg: f(x, /<Message>([\s\S]*?)<\/Message>/).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&amp;/g, "&"), data: data });
  }
  return r;
}
function bootTimes(count) {
  var e = events("System", "*[System[Provider[@Name='Microsoft-Windows-Kernel-General'] and (EventID=12 or EventID=13)]]", count || 0, true);
  return e;
}

// ---------- dmesg ----------
function dmesg(args) {
  var g = getopt(args, { short: "TtHkl:rxPdL::", long: { "ctime": ["T", 0], "notime": ["t", 0], "human": ["H", 0], "kernel": ["k", 0], "level": ["l", 1], "raw": ["r", 0],
    "decode": ["x", 0], "nopager": ["P", 0], "show-delta": ["d", 0], "color": ["L", 2], "time-format": ["tf", 1], "since": ["since", 1], "help": ["help", 0], "version": ["version", 0] } });
  var ctime = false, notime = false, levels = null, decode = false, iso = false, i;
  var LV = { emerg: 1, alert: 1, crit: 1, err: 2, warn: 3, notice: 4, info: 4, debug: 5 };
  for (i = 0; i < g.o.length; i++) {
    var k = g.o[i][0], v = g.o[i][1];
    if (k == "T") ctime = true; else if (k == "t") notime = true; else if (k == "x") decode = true;
    else if (k == "tf") { if (v == "iso") iso = true; else if (v == "ctime") ctime = true; else if (v == "notime") notime = true; }
    else if (k == "l") { levels = []; var ls = v.split(","); for (var j = 0; j < ls.length; j++) { if (LV[ls[j]] == null) usageError("unknown level '" + ls[j] + "'"); levels.push(LV[ls[j]]); } }
    else if (k == "help") printHelp([
      "Usage: dmesg [options]",
      "Display the messages Windows logged in the System log since the last start.",
      "",
      "  -l, --level LIST   restrict output to the given levels: emerg,alert,crit,err,warn,notice,info,debug",
      "  -T, --ctime        show human-readable timestamp",
      "      --time-format iso  show timestamp in ISO-8601 format",
      "  -t, --notime       don't show any timestamp with messages",
      "  -x, --decode       decode level number to human-readable string",
      "",
      "Times in brackets are seconds since the start of Windows (Kernel-General event 12)."]);
    else if (k == "version") printVersion();
  }
  var b = events("System", "*[System[Provider[@Name='Microsoft-Windows-Kernel-General'] and EventID=12]]", 1, true);
  var boot = b.length ? b[0].ms : 0;
  var xp = "*[System[TimeCreated[@SystemTime&gt;='" + strftime("%Y-%m-%dT%H:%M:%S", new Date(boot), true) + ".000Z']" + (levels ? " and (" + (function () { var a = []; for (var q = 0; q < levels.length; q++) a.push("Level=" + levels[q]); return a.join(" or "); })() + ")" : "") + "]]";
  var e = events("System", xp.replace(/&gt;/g, ">"), 0, false);
  var NAMES = { 1: "crit", 2: "err", 3: "warn", 4: "info", 0: "info", 5: "debug" };
  for (i = 0; i < e.length; i++) {
    var ev = e[i], pre = "";
    if (decode) pre += padR("kern  :" + padL(NAMES[ev.level] || "info", 6) + " : ", 0);
    if (!notime) {
      if (ctime) pre += "[" + strftime("%a %b %e %H:%M:%S %Y", new Date(ev.ms)) + "] ";
      else if (iso) pre += strftime("%Y-%m-%dT%H:%M:%S,", new Date(ev.ms)) + pad0(Math.floor(ev.ms % 1000) * 1000 + ev.us, 6) + tzOffset(new Date(ev.ms), true) + " ";
      else { var s = Math.max(0, ev.ms - boot) / 1000; pre += "[" + padL(s.toFixed(6), 12) + "] "; }
    }
    var lines = trim(ev.msg).replace(/\r\n?/g, "\n").split("\n");
    out(nameBytes(pre + ev.src + ": " + lines[0]) + "\r\n");
    for (var l = 1; l < lines.length; l++) if (trim(lines[l])) out(nameBytes(lines[l]) + "\r\n");
  }
  return 0;
}

// ---------- last ----------
var SIDNAMES = {};
function sidName(sid) {
  if (!sid) return "?";
  if (SIDNAMES[sid]) return SIDNAMES[sid];
  var n = sid;
  try { var o = GetObject("winmgmts:{impersonationLevel=impersonate}!\\\\.\\root\\cimv2:Win32_SID.SID='" + sid + "'"); if (o.AccountName) n = o.AccountName; } catch (e) {}
  return SIDNAMES[sid] = n;
}
function last(args) {
  var g = getopt(args, { short: "n:FxRiwa", num: true, long: { "limit": ["n", 1], "fulltimes": ["F", 0], "system": ["x", 0], "nohostname": ["R", 0], "help": ["help", 0], "version": ["version", 0] } });
  var limit = 0, full = false, sys = false, i;
  for (i = 0; i < g.o.length; i++) {
    var k = g.o[i][0], v = g.o[i][1];
    if (k == "n" || k == "NUM") limit = num(v, "number"); else if (k == "F") full = true; else if (k == "x") sys = true;
    else if (k == "help") printHelp([
      "Usage: last [options] [username...]",
      "Show a listing of last logged in users, and of system starts.",
      "",
      "  -n, --limit NUMBER   how many lines to show",
      "  -F, --fulltimes      print full login and logout times and dates",
      "  -x, --system         display system shutdown entries",
      "",
      "Logons come from the Winlogon events 7001 and 7002 in the System log, starts and",
      "shutdowns from Kernel-General 12 and 13; they reach as far back as the System log."]);
    else if (k == "version") printVersion();
  }
  var ev = events("System", "*[System[(Provider[@Name='Microsoft-Windows-Winlogon'] and (EventID=7001 or EventID=7002)) or (Provider[@Name='Microsoft-Windows-Kernel-General'] and (EventID=12 or EventID=13))]]", 0, false);
  // pair logons with the next logoff of the same user, or the next shutdown
  var rows = [], open = {}, now = new Date().getTime(), lastShut = null;
  for (i = 0; i < ev.length; i++) {
    var e = ev[i];
    if (e.src == "Microsoft-Windows-Winlogon") {
      var sid = e.data.UserSid || e.sid, user = sidName(sid);
      if (e.id == 7001) { var row = { user: user, tty: "console", from: e.ms, to: null, end: "still logged in" }; rows.push(row); open[sid] = row; }
      else if (open[sid]) { open[sid].to = e.ms; open[sid].end = null; delete open[sid]; }
    } else if (e.id == 12) {
      for (var s in open) { open[s].to = lastShut || e.ms; open[s].end = lastShut ? null : "crash"; } open = {};
      rows.push({ user: "reboot", tty: "system boot", from: e.ms, to: null, end: "still running", boot: true });
      lastShut = null;
    } else if (e.id == 13) {
      lastShut = e.ms;
      for (var j = rows.length - 1; j >= 0; j--) if (rows[j].boot && rows[j].to == null) { rows[j].to = e.ms; rows[j].end = null; break; }
      if (sys) rows.push({ user: "shutdown", tty: "system down", from: e.ms, to: null, end: "" });
    }
  }
  var wanted = g.rest, outRows = [];
  for (i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    if (wanted.length && !has(wanted, r.user) && !(r.boot && has(wanted, "reboot"))) continue;
    if (r.boot && !wanted.length && false) continue;
    outRows.push(r);
    if (limit && outRows.length >= limit) break;
  }
  function t(ms) { return full ? strftime("%a %b %e %H:%M:%S %Y", new Date(ms)) : strftime("%a %b %e %H:%M", new Date(ms)); }
  function dur(a, b) { var m = Math.floor((b - a) / 60000), d = Math.floor(m / 1440); return "(" + (d ? d + "+" : "") + pad0(Math.floor(m % 1440 / 60), 2) + ":" + pad0(m % 60, 2) + ")"; }
  for (i = 0; i < outRows.length; i++) {
    var o = outRows[i], tail;
    if (o.end === "") tail = "";
    else if (o.to != null) tail = " - " + (full ? strftime("%a %b %e %H:%M:%S %Y", new Date(o.to)) : strftime("%H:%M", new Date(o.to))) + "  " + dur(o.from, o.to);
    else tail = (o.end == "crash" ? " - crash " : "   ") + (o.end == "still running" || o.end == "still logged in" ? o.end : "") + (o.end == "crash" ? dur(o.from, o.to || now) : "");
    out(nameBytes(padR(o.user, 8) + " " + padR(o.tty, 12) + " " + padR(o.boot || o.user == "shutdown" ? env("COMPUTERNAME") : "", 16) + " " + t(o.from) + tail).replace(/\s+$/, "") + "\r\n");
  }
  out("\r\nwtmp begins " + (ev.length ? t(ev[0].ms) : t(now)) + "\r\n");
  return 0;
}

// ---------- mount, umount, blkid ----------
function volumes() {
  var r = [], v = wmiQuery("SELECT DeviceID,DriveLetter,Name,Label,FileSystem,SerialNumber,DriveType,Capacity FROM Win32_Volume"), i;
  for (i = 0; i < v.length; i++) r.push({ dev: v[i].DeviceID, letter: v[i].DriveLetter || "", name: v[i].Name || "", label: v[i].Label || "", fs: v[i].FileSystem || "",
    serial: v[i].SerialNumber != null ? pad0((v[i].SerialNumber >>> 0).toString(16).toUpperCase(), 8).replace(/^(....)(....)$/, "$1-$2") : "", type: v[i].DriveType });
  return r;
}
function mount(args) {
  var g = getopt(args, { short: "lt:o:rwv", long: { "types": ["t", 1], "options": ["o", 1], "read-only": ["r", 0], "verbose": ["v", 0], "help": ["help", 0], "version": ["version", 0] } });
  var type = null, show = false, i;
  for (i = 0; i < g.o.length; i++) {
    var k = g.o[i][0], v = g.o[i][1];
    if (k == "t") type = v.toLowerCase(); else if (k == "l") show = true;
    else if (k == "help") printHelp([
      "Usage:",
      " mount [-l] [-t type]           list what is mounted",
      " mount \\\\server\\share X:         connect a network share (net use)",
      " mount -t subst FOLDER X:       give a folder a drive letter (subst)",
      " mount \\\\?\\Volume{...}\\ FOLDER  mount a volume on an empty folder (mountvol)",
      "",
      "  -t, --types TYPE   limit the list to TYPE (ntfs, refs, fat32, exfat, cifs, subst), or choose how to mount"]);
    else if (k == "version") printVersion();
  }
  if (g.rest.length == 2) {
    var src = g.rest[0], dst = g.rest[1], r;
    if (type == "subst" || (!/^\\\\/.test(src) && fso.FolderExists(src) && /^[A-Za-z]:$/.test(dst))) r = capture("subst " + dst + " \"" + fso.GetAbsolutePathName(src) + "\"");
    else if (/^\\\\\?\\Volume/i.test(src)) r = capture("mountvol \"" + dst + "\" " + src);
    else if (/^\\\\/.test(src)) r = capture("net use " + dst + " \"" + src + "\"");
    else { warn(src + ": not a network share, folder or volume"); return 32; }
    if (r.code) { warn(trim(r.err || r.out) || "failed"); return 32; }
    return 0;
  }
  if (g.rest.length) usageError("bad usage", 1);
  var lines = [], ld = wmiQuery("SELECT DeviceID,DriveType,FileSystem,ProviderName,VolumeName,Access FROM Win32_LogicalDisk"), subst = {};
  var sr = capture("subst"); var sl = sr.out.split(/\r?\n/);
  for (i = 0; i < sl.length; i++) { var m = /^([A-Z]:)\\: => (.*)$/.exec(sl[i]); if (m) subst[m[1]] = m[2]; }
  for (i = 0; i < ld.length; i++) {
    var d = ld[i], l = d.DeviceID, ro = d.Access == 1 ? "ro" : "rw", t;
    if (subst[l]) { t = "subst"; lines.push([subst[l], l + "\\", t, ro]); continue; }
    if (d.DriveType == 4) { t = "cifs"; lines.push([d.ProviderName || "?", l + "\\", t, ro]); continue; }
    if (!d.FileSystem) continue;
    t = d.FileSystem.toLowerCase();
    lines.push([l, l + "\\", t, ro + (d.VolumeName && show ? "" : "")]);
    if (show && d.VolumeName) lines[lines.length - 1].push(d.VolumeName);
  }
  var vs = volumes();
  for (i = 0; i < vs.length; i++) if (!vs[i].letter && vs[i].name && !/^\\\\\?\\/.test(vs[i].name)) lines.push([vs[i].dev, vs[i].name, vs[i].fs.toLowerCase(), "rw"]);
  for (i = 0; i < lines.length; i++) {
    if (type && lines[i][2] != type) continue;
    out(nameBytes(lines[i][0] + " on " + lines[i][1] + " type " + lines[i][2] + " (" + lines[i][3] + ")" + (lines[i][4] ? " [" + lines[i][4] + "]" : "")) + "\r\n");
  }
  return 0;
}
function umount(args) {
  var g = getopt(args, { short: "flv", long: { "force": ["f", 0], "lazy": ["l", 0], "verbose": ["v", 0], "help": ["help", 0], "version": ["version", 0] } });
  var force = false, i;
  for (i = 0; i < g.o.length; i++) {
    var k = g.o[i][0];
    if (k == "f") force = true;
    else if (k == "help") printHelp(["Usage: umount [-f] {X: | FOLDER | \\\\server\\share}...", "Disconnect a network drive (net use /delete), remove a subst drive, or unmount a volume folder (mountvol /d)."]);
    else if (k == "version") printVersion();
  }
  if (!g.rest.length) usageError("bad usage");
  var status = 0, subst = {}, sl = capture("subst").out.split(/\r?\n/);
  for (i = 0; i < sl.length; i++) { var m = /^([A-Z]:)\\: =>/.exec(sl[i]); if (m) subst[m[1]] = true; }
  for (i = 0; i < g.rest.length; i++) {
    var t = g.rest[i].replace(/\\$/, ""), r;
    if (/^[A-Za-z]:$/.test(t) && subst[t.toUpperCase()]) r = capture("subst " + t + " /d");
    else if (/^[A-Za-z]:$/.test(t) || /^\\\\/.test(t)) r = capture("net use " + t + " /delete" + (force ? " /y" : ""));
    else r = capture("mountvol \"" + fso.GetAbsolutePathName(t) + "\\\" /d");
    if (r.code) { warn(g.rest[i] + ": " + (trim(r.err || r.out).split(/\r?\n/)[0] || "not mounted")); status = 32; }
  }
  return status;
}
function blkid(args) {
  var g = getopt(args, { short: "o:s:", long: { "output": ["o", 1], "match-tag": ["s", 1], "help": ["help", 0], "version": ["version", 0] } });
  var fmt = "full", tags = null, i;
  for (i = 0; i < g.o.length; i++) {
    var k = g.o[i][0], v = g.o[i][1];
    if (k == "o") fmt = v; else if (k == "s") (tags = tags || []).push(v.toUpperCase());
    else if (k == "help") printHelp(["Usage: blkid [-o value|export|full] [-s TAG] [X:]...", "Show the label, serial (UUID), file system and volume id (PARTUUID) of volumes."]);
    else if (k == "version") printVersion();
  }
  var vs = volumes(), status = 2, wanted = [];
  for (i = 0; i < g.rest.length; i++) wanted.push(g.rest[i].replace(/\\$/, "").toUpperCase());
  for (i = 0; i < vs.length; i++) {
    var v = vs[i], name = v.letter || v.dev;
    if (wanted.length && !has(wanted, (v.letter || "").toUpperCase()) && !has(wanted, v.dev.toUpperCase())) continue;
    if (!v.fs) continue;
    status = 0;
    var t = [], guid = /\{([^}]*)\}/.exec(v.dev);
    if (v.label) t.push(["LABEL", v.label]); if (v.serial) t.push(["UUID", v.serial]); t.push(["TYPE", v.fs.toLowerCase()]); if (guid) t.push(["PARTUUID", guid[1].toLowerCase()]);
    var sel = [];
    for (var j = 0; j < t.length; j++) if (!tags || has(tags, t[j][0])) sel.push(t[j]);
    if (fmt == "value") { for (j = 0; j < sel.length; j++) out(nameBytes(sel[j][1]) + "\r\n"); }
    else if (fmt == "export") { out("DEVNAME=" + nameBytes(name) + "\r\n"); for (j = 0; j < sel.length; j++) out(sel[j][0] + "=" + nameBytes(sel[j][1]) + "\r\n"); out("\r\n"); }
    else { var p = []; for (j = 0; j < sel.length; j++) p.push(sel[j][0] + "=" + q(sel[j][1])); out(nameBytes(name + (/:$/.test(name) ? " " : ": ") + p.join(" ")) + "\r\n"); }
  }
  return status;
}

function main(cmd) {
  jsMain(cmd, { lsblk: lsblk, lscpu: lscpu, lsusb: lsusb, lspci: lspci, last: last, mount: mount, umount: umount, blkid: blkid, dmesg: dmesg });
}
