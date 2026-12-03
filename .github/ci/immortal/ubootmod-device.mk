define Device/xiaomi_redmi-ax3000-ubootmod
	$(call Device/redmi_ax3000_nss)
	DEVICE_VENDOR := Xiaomi
	DEVICE_MODEL := Redmi AX3000
	DEVICE_VARIANT := ubootmod (single rootfs layout)
	DEVICE_ALT0_VENDOR := Xiaomi
	DEVICE_ALT0_MODEL := CR8806
	DEVICE_ALT0_VARIANT := M79 (single rootfs layout)
	DEVICE_ALT1_VENDOR := Xiaomi
	DEVICE_ALT1_MODEL := CR8808
	DEVICE_ALT1_VARIANT := M79 (single rootfs layout)
	DEVICE_ALT2_VENDOR := Xiaomi
	DEVICE_ALT2_MODEL := CR8809
	DEVICE_ALT2_VARIANT := M79 (single rootfs layout)
	DEVICE_DTS := ipq5000-ax3000-nss
	DEVICE_DTS_CONFIG := config@mp02.1
	BOARD_NAME := redmi_ax3000
	SUPPORTED_DEVICES := redmi,ax3000 xiaomi,redmi-ax3000-ubootmod
	NAND_SIZE := 128m
	DEVICE_PACKAGES += -luci-app-cr881x-wan-mode -luci-app-zcop-dashboard \
		-luci-theme-zcop -kmod-qca-nss-drv-pppoe \
		iperf3 usteer luci-app-usteer
endef
TARGET_DEVICES += xiaomi_redmi-ax3000-ubootmod