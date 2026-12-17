'use strict';
'require view';
'require form';
'require uci';
'require fs';
'require poll';

function getStatus() {
	return fs.exec('/usr/sbin/nss-wan-qos-status').then(function(res) {
		return (res && res.stdout) ? res.stdout : '（无状态输出）';
	}).catch(function() {
		return '（无法读取状态）';
	});
}

return view.extend({
	load: function() {
		return Promise.all([ uci.load('nss_wan_qos'), getStatus() ]);
	},

	render: function(data) {
		var status = data[1];

		var map = new form.Map('nss_wan_qos', 'NSS WAN QoS',
			'基于 NSS 硬件路径的 WAN 整形（nsstbl + nssfq_codel），转发仍由 NSS/ECM 加速。速率单位 kbit/s，0 = 该方向不限速。适用于插在 QinQ conduit 上的有线 WAN。');

		var s = map.section(form.NamedSection, 'wan', 'wan_qos', 'WAN 整形');
		s.addremove = false;

		var o = s.option(form.Flag, 'enabled', '启用');
		o.default = '0';
		o.rmempty = false;
		o.description = '保存并应用后会自动重新部署队列（procd reload trigger）。';

		o = s.option(form.Value, 'upload', '上行限速 (kbit/s)');
		o.default = '0';
		o.datatype = 'range(0,1000000)';
		o.description = 'WAN conduit（eth0）出口整形；建议设为实测上行的 90–95%。0 = 不限速。';

		o = s.option(form.Value, 'download', '下行限速 (kbit/s)');
		o.default = '0';
		o.datatype = 'range(0,1000000)';
		o.description = '经 NSS IFB（ifb-nss-wan）入口整形；建议设为实测下行的 90–95%。0 = 不限速。';

		var pre = E('pre', {
			'style': 'margin:1em 0;padding:1em;background:#f5f5f5;border:1px solid #ddd;overflow:auto;max-height:24em;white-space:pre-wrap'
		}, status);

		poll.add(function() {
			return getStatus().then(function(out) { pre.textContent = out; });
		}, 5);

		return map.render().then(function(node) {
			return E('div', {}, [
				node,
				E('h3', {}, '当前队列状态（tc qdisc）'),
				pre
			]);
		});
	}
});
