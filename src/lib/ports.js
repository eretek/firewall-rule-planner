/*! Eretek — TCP/UDP port bilgi tabanı ve maruziyet değerlendirmesi (ağ isteği yok). */
(function (root) {
	'use strict';
	var ERT = root.ERT = root.ERT || {};
	// [port, proto (t|u|tu), servis, kategori, açık metin (1 = trafik şifresiz)]
	var D = [
		[7, 'tu', 'Echo', 'legacy', 1], [9, 'tu', 'Discard', 'legacy', 1], [13, 'tu', 'Daytime', 'legacy', 1], [19, 'u', 'CHARGEN', 'legacy', 1],
		[20, 't', 'FTP data', 'legacy', 1], [21, 't', 'FTP', 'legacy', 1], [22, 't', 'SSH / SFTP / SCP', 'admin', 0], [23, 't', 'Telnet', 'legacy', 1],
		[25, 't', 'SMTP', 'mail', 1], [37, 'tu', 'Time', 'legacy', 1], [43, 't', 'WHOIS', 'other', 1], [49, 'tu', 'TACACS', 'dir', 1],
		[53, 'tu', 'DNS', 'infra', 1], [67, 'u', 'DHCP server', 'infra', 1], [68, 'u', 'DHCP client', 'infra', 1], [69, 'u', 'TFTP', 'legacy', 1],
		[79, 't', 'Finger', 'legacy', 1], [80, 't', 'HTTP', 'web', 1], [81, 't', 'HTTP alt', 'web', 1], [88, 'tu', 'Kerberos', 'dir', 0],
		[102, 't', 'Siemens S7 (ISO-TSAP)', 'ot', 1], [110, 't', 'POP3', 'mail', 1], [111, 'tu', 'RPCbind / portmapper', 'file', 1], [113, 't', 'Ident', 'legacy', 1],
		[119, 't', 'NNTP', 'other', 1], [123, 'u', 'NTP', 'infra', 1], [135, 'tu', 'Microsoft RPC endpoint mapper', 'admin', 1],
		[137, 'u', 'NetBIOS name', 'file', 1], [138, 'u', 'NetBIOS datagram', 'file', 1], [139, 't', 'NetBIOS session (SMB)', 'file', 1],
		[143, 't', 'IMAP', 'mail', 1], [161, 'u', 'SNMP', 'mon', 1], [162, 'u', 'SNMP trap', 'mon', 1], [177, 'u', 'XDMCP', 'admin', 1],
		[179, 't', 'BGP', 'infra', 1], [389, 'tu', 'LDAP', 'dir', 1], [427, 'tu', 'SLP', 'legacy', 1], [443, 'tu', 'HTTPS / QUIC', 'web', 0],
		[445, 't', 'SMB / CIFS', 'file', 0], [464, 'tu', 'Kerberos password', 'dir', 0], [465, 't', 'SMTPS', 'mail', 0], [500, 'u', 'IKE (IPsec)', 'vpn', 0],
		[502, 't', 'Modbus TCP', 'ot', 1], [512, 't', 'rexec', 'legacy', 1], [513, 't', 'rlogin', 'legacy', 1], [514, 'tu', 'Syslog / rsh', 'mon', 1],
		[515, 't', 'LPD printer', 'print', 1], [520, 'u', 'RIP', 'infra', 1], [548, 't', 'AFP (Apple file)', 'file', 0], [554, 'tu', 'RTSP', 'cam', 1],
		[587, 't', 'SMTP submission', 'mail', 0], [623, 'u', 'IPMI (BMC)', 'admin', 1], [631, 'tu', 'IPP / CUPS', 'print', 1], [636, 't', 'LDAPS', 'dir', 0],
		[853, 't', 'DNS over TLS', 'infra', 0], [873, 't', 'rsync', 'file', 1], [902, 't', 'VMware ESXi / vCenter', 'admin', 0], [989, 't', 'FTPS data', 'file', 0],
		[990, 't', 'FTPS', 'file', 0], [993, 't', 'IMAPS', 'mail', 0], [995, 't', 'POP3S', 'mail', 0], [1080, 't', 'SOCKS proxy', 'proxy', 1],
		[1194, 'tu', 'OpenVPN', 'vpn', 0], [1433, 't', 'Microsoft SQL Server', 'db', 0], [1434, 'u', 'SQL Server Browser', 'db', 1], [1521, 't', 'Oracle DB listener', 'db', 1],
		[1701, 'u', 'L2TP', 'vpn', 0], [1723, 't', 'PPTP', 'legacy', 0], [1812, 'u', 'RADIUS auth', 'dir', 0], [1813, 'u', 'RADIUS accounting', 'dir', 0],
		[1883, 't', 'MQTT', 'iot', 1], [1900, 'u', 'SSDP / UPnP', 'iot', 1], [2000, 't', 'Cisco SCCP', 'voip', 1], [2049, 'tu', 'NFS', 'file', 1],
		[2082, 't', 'cPanel', 'admin', 1], [2083, 't', 'cPanel (TLS)', 'admin', 0], [2181, 't', 'ZooKeeper', 'db', 1], [2222, 't', 'SSH alt / DirectAdmin', 'admin', 0],
		[2375, 't', 'Docker API (no TLS)', 'admin', 1], [2376, 't', 'Docker API (TLS)', 'admin', 0], [2379, 't', 'etcd', 'admin', 0], [2404, 't', 'IEC 60870-5-104', 'ot', 1],
		[3000, 't', 'Grafana / dev web', 'admin', 1], [3128, 't', 'Squid proxy', 'proxy', 1], [3260, 't', 'iSCSI', 'file', 1], [3268, 't', 'AD Global Catalog', 'dir', 1],
		[3269, 't', 'AD Global Catalog (TLS)', 'dir', 0], [3306, 't', 'MySQL / MariaDB', 'db', 0], [3389, 'tu', 'RDP', 'admin', 0], [3478, 'tu', 'STUN / TURN', 'voip', 0],
		[4369, 't', 'Erlang EPMD', 'db', 1], [4443, 't', 'HTTPS alt', 'web', 0], [4500, 'u', 'IPsec NAT-T', 'vpn', 0], [4786, 't', 'Cisco Smart Install', 'admin', 1],
		[4840, 't', 'OPC UA', 'ot', 0], [5000, 't', 'UPnP / Synology DSM', 'admin', 1], [5001, 't', 'Synology DSM (TLS)', 'admin', 0], [5060, 'tu', 'SIP', 'voip', 1],
		[5061, 't', 'SIP TLS', 'voip', 0], [5353, 'u', 'mDNS', 'iot', 1], [5355, 'u', 'LLMNR', 'legacy', 1], [5432, 't', 'PostgreSQL', 'db', 0],
		[5555, 't', 'Android ADB', 'admin', 1], [5601, 't', 'Kibana', 'admin', 1], [5672, 't', 'AMQP (RabbitMQ)', 'db', 1], [5900, 't', 'VNC', 'admin', 1],
		[5938, 'tu', 'TeamViewer', 'admin', 0], [5985, 't', 'WinRM (HTTP)', 'admin', 1], [5986, 't', 'WinRM (HTTPS)', 'admin', 0], [6000, 't', 'X11', 'admin', 1],
		[6379, 't', 'Redis', 'db', 1], [6443, 't', 'Kubernetes API', 'admin', 0], [6881, 'tu', 'BitTorrent', 'p2p', 1], [7547, 't', 'TR-069 (CWMP)', 'admin', 1],
		[8000, 't', 'HTTP alt / NVR web', 'web', 1], [8006, 't', 'Proxmox VE', 'admin', 0], [8008, 't', 'HTTP alt', 'web', 1], [8080, 't', 'HTTP proxy / alt', 'web', 1],
		[8081, 't', 'HTTP alt', 'web', 1], [8086, 't', 'InfluxDB', 'db', 1], [8088, 't', 'HTTP alt', 'web', 1], [8291, 't', 'MikroTik Winbox', 'admin', 0],
		[8443, 't', 'HTTPS alt / admin UI', 'web', 0], [8728, 't', 'MikroTik API', 'admin', 1], [8729, 't', 'MikroTik API (TLS)', 'admin', 0], [8888, 't', 'HTTP alt', 'web', 1],
		[9000, 't', 'HTTP alt / Portainer', 'admin', 1], [9090, 't', 'Cockpit / Prometheus', 'admin', 1], [9100, 't', 'JetDirect printing', 'print', 1], [9200, 't', 'Elasticsearch', 'db', 1],
		[9300, 't', 'Elasticsearch cluster', 'db', 1], [9443, 't', 'HTTPS alt / admin UI', 'admin', 0], [10000, 't', 'Webmin', 'admin', 0], [10050, 't', 'Zabbix agent', 'mon', 1],
		[10051, 't', 'Zabbix server', 'mon', 1], [11211, 'tu', 'Memcached', 'db', 1], [20000, 't', 'DNP3 / Usermin', 'ot', 1], [27017, 't', 'MongoDB', 'db', 1],
		[34567, 't', 'DVR/NVR (XMEye)', 'cam', 1], [37777, 't', 'Dahua DVR/NVR', 'cam', 1], [44818, 'tu', 'EtherNet/IP', 'ot', 1], [47808, 'u', 'BACnet', 'ot', 1],
		[50000, 't', 'SAP / dev', 'other', 1], [51820, 'u', 'WireGuard', 'vpn', 0]
	];
	var CATS = ['web', 'mail', 'vpn', 'infra', 'dir', 'file', 'db', 'admin', 'legacy', 'mon', 'ot', 'cam', 'voip', 'iot', 'proxy', 'print', 'p2p', 'other'];
	// Bölgeye göre kategori kararı: ok | warn | err
	var V = {
		internet: { web: 'ok', mail: 'ok', vpn: 'ok', infra: 'warn', dir: 'err', file: 'err', db: 'err', admin: 'err', legacy: 'err', mon: 'err', ot: 'err', cam: 'err', voip: 'warn', iot: 'err', proxy: 'err', print: 'err', p2p: 'warn', other: 'warn' },
		dmz: { web: 'ok', mail: 'ok', vpn: 'ok', infra: 'ok', dir: 'warn', file: 'warn', db: 'warn', admin: 'warn', legacy: 'err', mon: 'warn', ot: 'err', cam: 'warn', voip: 'ok', iot: 'warn', proxy: 'ok', print: 'warn', p2p: 'warn', other: 'warn' },
		lan: { web: 'ok', mail: 'ok', vpn: 'ok', infra: 'ok', dir: 'ok', file: 'ok', db: 'ok', admin: 'warn', legacy: 'warn', mon: 'ok', ot: 'warn', cam: 'ok', voip: 'ok', iot: 'ok', proxy: 'ok', print: 'ok', p2p: 'warn', other: 'ok' }
	};
	// İnternete açıkken her zaman kırmızı olan (aktif olarak sömürülen) portlar
	var CRIT = { 23: 1, 135: 1, 139: 1, 445: 1, 1433: 1, 2375: 1, 3389: 1, 4786: 1, 5900: 1, 6379: 1, 9200: 1, 11211: 1, 27017: 1, 623: 1, 7547: 1 };
	var BY = {};
	D.forEach(function (r) { (BY[r[0]] = BY[r[0]] || []).push({ port: r[0], proto: r[1], name: r[2], cat: r[3], clear: !!r[4] }); });
	function find(port, proto) {
		var l = BY[port] || [];
		if (!proto) { return l; }
		var p = proto === 'udp' ? 'u' : 't';
		return l.filter(function (x) { return x.proto.indexOf(p) !== -1; });
	}
	function search(q) {
		q = ERT.norm(q).replace(/[\s\-_/()]/g, '');
		if (q.length < 2) { return []; }
		return D.filter(function (r) { return ERT.norm(r[2]).replace(/[\s\-_/()]/g, '').indexOf(q) !== -1 || r[3] === q; })
			.map(function (r) { return { port: r[0], proto: r[1], name: r[2], cat: r[3], clear: !!r[4] }; });
	}
	/** Bir servisin bir bölgeye açılması için karar. */
	function verdict(e, zone) {
		var z = V[zone] || V.internet, v = z[e.cat] || 'warn';
		if (zone === 'internet' && CRIT[e.port]) { v = 'err'; }
		if (zone === 'internet' && e.clear && v === 'ok' && e.cat !== 'web' && e.cat !== 'mail' && e.cat !== 'infra') { v = 'warn'; }
		return v;
	}
	function range(p) { return p < 1024 ? 'wk' : (p < 49152 ? 'reg' : 'dyn'); }
	function protoLabel(p) { return p === 'tu' ? 'TCP/UDP' : (p === 'u' ? 'UDP' : 'TCP'); }

	var TX = {
		tr: { web: ['Web', 'TLS (HTTPS) zorunlu tutun; yönetim arayüzlerini aynı porttan yayınlamayın ve WAF/hız sınırı kullanın.'],
			mail: ['E-posta', 'Yalnız MX/posta sunucusunda açık olmalı; şifreli eşdeğerini (465/587/993/995) tercih edin.'],
			vpn: ['VPN', 'VPN ağ geçidinde açık olması normaldir; MFA, güncel firmware ve kaba kuvvet koruması şart.'],
			infra: ['Altyapı', 'Yalnız bu hizmeti dışarıya sunan sunucuda açın (ör. yetkili DNS); NTP/DHCP/yönlendirme protokollerini dışarı kapatın.'],
			dir: ['Dizin / kimlik', 'AD, LDAP, Kerberos ve RADIUS yalnız iç ağdan ve belirli sunuculardan erişilmeli; internete asla açmayın.'],
			file: ['Dosya paylaşımı', 'SMB, NFS, iSCSI ve rsync yalnız güvenilen segmentlerde açık olmalı; internete açık dosya paylaşımı fidye yazılımı giriş noktasıdır.'],
			db: ['Veritabanı / ara katman', 'Veritabanına yalnız uygulama sunucularından izin verin; internetten doğrudan erişim veri sızıntısının en yaygın nedenidir.'],
			admin: ['Uzaktan yönetim', 'Yönetim portlarını (RDP, SSH, VNC, WinRM, panel) yalnız VPN veya yönetim ağı üzerinden ve MFA ile açın.'],
			legacy: ['Eski / güvensiz', 'Şifresiz eski protokol; kapatın veya güvenli eşdeğerine (SSH, SFTP, LDAPS) geçin.'],
			mon: ['İzleme / log', 'SNMP, syslog ve izleme ajanlarını yalnız izleme sunucusundan erişilecek şekilde sınırlayın; SNMPv3 kullanın.'],
			ot: ['Endüstriyel (OT)', 'OT protokollerinde kimlik doğrulama yoktur; yalnız OT segmentinde, IT/OT DMZ ve uzaktan erişim çözümü üzerinden erişilmeli.'],
			cam: ['Kamera / NVR', 'Kayıt cihazlarını internete port yönlendirmeyle açmayın; VPN veya üreticinin bulut bağlantısını kullanın.'],
			voip: ['VoIP', 'SIP yalnız operatör IP\'lerine açılmalı; açık SIP portu dolandırıcılık (toll fraud) taramalarının hedefidir.'],
			iot: ['IoT / keşif', 'UPnP, mDNS, SSDP ve MQTT yerel ağ içindir; dışarıdan erişilebilir olmamalı.'],
			proxy: ['Proxy', 'Açık proxy kötüye kullanılır; kimlik doğrulama ve kaynak IP sınırı uygulayın.'],
			print: ['Yazdırma', 'Yazıcı portları yalnız iç ağda açık olmalı.'],
			p2p: ['P2P', 'Kurumsal ağda beklenmez; kaynağını bulun ve politikaya göre engelleyin.'],
			other: ['Diğer', 'Bu servisin gerçekten dışarıya sunulması gerekip gerekmediğini doğrulayın; gerekmiyorsa kapatın.'] },
		en: { web: ['Web', 'Enforce TLS (HTTPS); do not publish admin interfaces on the same port and use a WAF or rate limiting.'],
			mail: ['Email', 'Should be open only on the MX/mail server; prefer the encrypted equivalent (465/587/993/995).'],
			vpn: ['VPN', 'Normal on a VPN gateway; require MFA, current firmware and brute-force protection.'],
			infra: ['Infrastructure', 'Open only on servers that provide this service externally (e.g. authoritative DNS); keep NTP, DHCP and routing protocols internal.'],
			dir: ['Directory / identity', 'AD, LDAP, Kerberos and RADIUS must be reachable only from internal, specific servers; never expose them to the internet.'],
			file: ['File sharing', 'SMB, NFS, iSCSI and rsync belong in trusted segments only; internet-facing file shares are a common ransomware entry point.'],
			db: ['Database / middleware', 'Allow the database only from application servers; direct internet access is the most common cause of data leaks.'],
			admin: ['Remote administration', 'Expose admin ports (RDP, SSH, VNC, WinRM, panels) only via VPN or a management network, with MFA.'],
			legacy: ['Legacy / insecure', 'Cleartext legacy protocol; disable it or move to the secure equivalent (SSH, SFTP, LDAPS).'],
			mon: ['Monitoring / logging', 'Limit SNMP, syslog and monitoring agents to the monitoring server; use SNMPv3.'],
			ot: ['Industrial (OT)', 'OT protocols have no authentication; keep them in the OT segment and reach them only through an IT/OT DMZ and a remote-access solution.'],
			cam: ['Camera / NVR', 'Do not expose recorders with port forwarding; use a VPN or the vendor cloud connection.'],
			voip: ['VoIP', 'Allow SIP only from carrier IPs; open SIP ports are constantly scanned for toll fraud.'],
			iot: ['IoT / discovery', 'UPnP, mDNS, SSDP and MQTT are meant for the local network and must not be reachable from outside.'],
			proxy: ['Proxy', 'Open proxies get abused; require authentication and restrict source IPs.'],
			print: ['Printing', 'Printer ports should be open on the internal network only.'],
			p2p: ['P2P', 'Not expected on a corporate network; find the source and block it per policy.'],
			other: ['Other', 'Confirm the service really has to be reachable; if not, close it.'] },
		de: { web: ['Web', 'TLS (HTTPS) erzwingen; Admin-Oberflächen nicht auf demselben Port veröffentlichen, WAF oder Ratenbegrenzung nutzen.'],
			mail: ['E-Mail', 'Nur auf dem MX-/Mailserver offen; verschlüsselte Varianten (465/587/993/995) bevorzugen.'],
			vpn: ['VPN', 'Auf einem VPN-Gateway normal; MFA, aktuelle Firmware und Brute-Force-Schutz sind Pflicht.'],
			infra: ['Infrastruktur', 'Nur auf Servern öffnen, die den Dienst extern anbieten (z. B. autoritatives DNS); NTP, DHCP und Routing-Protokolle intern halten.'],
			dir: ['Verzeichnis / Identität', 'AD, LDAP, Kerberos und RADIUS nur intern von bestimmten Servern erreichbar machen; nie ins Internet.'],
			file: ['Dateifreigabe', 'SMB, NFS, iSCSI und rsync nur in vertrauenswürdigen Segmenten; offene Freigaben sind ein häufiger Ransomware-Einstieg.'],
			db: ['Datenbank / Middleware', 'Datenbank nur von Applikationsservern erlauben; direkter Internetzugriff ist die häufigste Ursache für Datenlecks.'],
			admin: ['Fernverwaltung', 'Admin-Ports (RDP, SSH, VNC, WinRM, Panels) nur über VPN oder Managementnetz und mit MFA freigeben.'],
			legacy: ['Veraltet / unsicher', 'Unverschlüsseltes Altprotokoll; abschalten oder auf die sichere Variante (SSH, SFTP, LDAPS) wechseln.'],
			mon: ['Monitoring / Logging', 'SNMP, Syslog und Monitoring-Agenten auf den Monitoring-Server beschränken; SNMPv3 verwenden.'],
			ot: ['Industrie (OT)', 'OT-Protokolle haben keine Authentifizierung; nur im OT-Segment und über IT/OT-DMZ und Fernzugriffslösung erreichbar machen.'],
			cam: ['Kamera / NVR', 'Rekorder nicht per Portweiterleitung veröffentlichen; VPN oder Herstellercloud verwenden.'],
			voip: ['VoIP', 'SIP nur von Provider-IPs erlauben; offene SIP-Ports werden laufend auf Gebührenbetrug gescannt.'],
			iot: ['IoT / Discovery', 'UPnP, mDNS, SSDP und MQTT sind für das lokale Netz gedacht und dürfen von außen nicht erreichbar sein.'],
			proxy: ['Proxy', 'Offene Proxys werden missbraucht; Authentifizierung und Quell-IP-Beschränkung erzwingen.'],
			print: ['Drucken', 'Druckerports nur im internen Netz öffnen.'],
			p2p: ['P2P', 'Im Unternehmensnetz nicht zu erwarten; Quelle finden und gemäß Richtlinie sperren.'],
			other: ['Sonstiges', 'Prüfen, ob der Dienst wirklich erreichbar sein muss; sonst schließen.'] }
	};
	function cat(k, lang) { return ((TX[lang] || TX.en)[k] || TX.en.other)[0]; }
	function adv(k, lang) { return ((TX[lang] || TX.en)[k] || TX.en.other)[1]; }
	ERT.ports = { list: D, cats: CATS, find: find, search: search, verdict: verdict, range: range, protoLabel: protoLabel, crit: CRIT, cat: cat, adv: adv };
}(typeof window !== 'undefined' ? window : globalThis));
