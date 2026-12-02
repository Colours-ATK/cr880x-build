'use strict';
'require view';
'require fs';
'require poll';
'require dom';

function getStatus() {
	return fs.exec('/usr/sbin/nss-status', ['-j']).then(function(res) {
		if (res.code !== 0)
			throw new Error(res.stderr || 'nss-status failed');
		return JSON.parse(res.stdout);
	});
}

function badge(state) {
	var map = {
		active:  ['#2e7d32', 'NSS 卸载已启用'],
		stalled: ['#c62828', 'NSS 驱动已加载，但未确认固件启动'],
		host:    ['#f9a825', '主机转发（NSS 未启用）']
	};
	var m = map[state] || ['#757575', state];
	return E('div', {
		'style': 'display:inline-block;padding:.3em .8em;border-radius:.3em;color:#fff;font-weight:bold;background:' + m[0]
	}, [ m[1] ]);
}

function row(label, value) {
	return E('tr', { 'class': 'tr' }, [
		E('td', { 'class': 'td left', 'style': 'min-width:30%' }, label),
		E('td', { 'class': 'td left' }, Array.isArray(value) ? value : [ value ])
	]);
}

function fmt_bytes(n) {
	n = Number(n) || 0;
	if (n >= 1073741824) return (n / 1073741824).toFixed(2) + ' GiB';
	if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MiB';
	if (n >= 1024) return (n / 1024).toFixed(1) + ' KiB';
	return String(n) + ' B';
}

function renderStatus(d) {
	var core = d.core || {};
	var ecm = d.ecm || {};
	var ipv4 = d.ipv4 || {};
	var n2h = d.n2h || {};
	var temps = (d.temps || []).map(function(t) { return t.name + ' ' + t.temp + '°C'; });
	var coreText = (core.avg != null)
		? core.min + '% / ' + core.avg + '% / ' + core.max + '%（最小 / 平均 / 最大）'
		: '不可用';

	var qinqRows = (d.qinq || []).map(function(n) {
		return E('tr', { 'class': 'tr' }, [
			E('td', { 'class': 'td', 'data-title': '端口' }, [ n.port ]),
			E('td', { 'class': 'td', 'data-title': 'if_num' }, [ String(n.ifnum) ]),
			E('td', { 'class': 'td', 'data-title': 'SVID' }, [ String(n.svid) ]),
			E('td', { 'class': 'td', 'data-title': 'VID' }, [ String(n.vid) ]),
			E('td', { 'class': 'td', 'data-title': '父节点' }, [ String(n.parent) ]),
			E('td', { 'class': 'td', 'data-title': 'phys_if' }, [ String(n.phys) ])
		]);
	});

	return E('div', {}, [
		E('p', {}, badge(d.state)),
		E('table', { 'class': 'table' }, [
			row('NSS 固件', d.fw_version || '未知'),
			row('NSS 核心负载', coreText),
			row('ECM 加速连接', d.ecm_loaded
				? (ecm.ipv4 + ' IPv4 / ' + ecm.ipv6 + ' IPv6 / ' + ecm.multicast + ' 组播')
				: 'ECM 未加载'),
			row('Wi-Fi 数据面', d.wifi_offload ? 'NSS 卸载（ath11k 走 NSS）' : '主机路径'),
			row('QinQ 交换节点', d.qinq_loaded ? (d.qinq || []).length + ' 个' : '未加载'),
			row('温度', temps.length ? temps.join('，') : '不可用')
		]),
		E('h3', {}, 'IPv4 卸载统计'),
		E('table', { 'class': 'table' }, [
			row('已卸载接收', (ipv4.rx_pkts || 0) + ' 包 / ' + fmt_bytes(ipv4.rx_byts)),
			row('未加速 TCP', (ipv4.tcp_no_icme || 0) + ' 包'),
			row('未加速 UDP', (ipv4.udp_no_icme || 0) + ' 包'),
			row('NSS→主机', (n2h.rx_pkts || 0) + ' 包 / ' + fmt_bytes(n2h.rx_byts)),
			row('主机→NSS', (n2h.tx_pkts || 0) + ' 包 / ' + fmt_bytes(n2h.tx_byts))
		]),
		E('h3', {}, 'QinQ VLAN 节点'),
		E('table', { 'class': 'table' }, [
			E('tr', { 'class': 'tr table-titles' }, [
				E('th', { 'class': 'th' }, '端口'),
				E('th', { 'class': 'th' }, 'if_num'),
				E('th', { 'class': 'th' }, 'SVID'),
				E('th', { 'class': 'th' }, 'VID'),
				E('th', { 'class': 'th' }, '父节点'),
				E('th', { 'class': 'th' }, 'phys_if')
			])
		].concat(qinqRows.length ? qinqRows : [
			E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td', 'colspan': '6' }, '没有 QinQ 节点（主机栈或尚未建链）')
			])
		])),
		E('p', {}, E('em', {}, '已卸载包由 NSS 固件直接转发，不经过 CPU；“未加速”和“NSS↔主机”是异常/控制路径的计数。ECM 加速连接为空闲时的 0 属正常。'))
	]);
}

return view.extend({
	load: getStatus,

	render: function(data) {
		var container = E('div', {}, renderStatus(data));

		poll.add(function() {
			return getStatus().then(function(d) {
				dom.content(container, renderStatus(d));
			});
		}, 10);

		return E('div', {}, [
			E('h2', {}, 'NSS 状态'),
			container
		]);
	},

	handleSave: null,
	handleSaveApply: null,
	handleReset: null
});