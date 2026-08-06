/**
 * 使用 ZXing 替换原有的扫码核心逻辑
 */
const showScanModal = () => {
  return new Promise((resolve, reject) => {
    // 1. 创建 UI（保持你原有的 HTML 结构不变）
    const scanModal = document.createElement('div')
    scanModal.className = 'scan-modal'
    scanModal.innerHTML = `
      <div class="scan-overlay">
        <div class="scan-header">
          <span class="scan-title">扫码</span>
          <button class="scan-close">×</button>
        </div>
        <div class="scan-container">
          <video id="scan-video" autoplay playsinline muted></video>
          <div class="scan-frame">
            <div class="scan-line"></div>
          </div>
          <div class="scan-tip">将条形码对准扫描框</div>
        </div>
      </div>
    `
    document.body.appendChild(scanModal)

    // 2. 初始化 ZXing 的解码器
    // BrowserMultiFormatReader 会自动处理摄像头流和 Canvas 采样
    const codeReader = new ZXing.BrowserMultiFormatReader();
    const videoElement = document.getElementById('scan-video');

    // 3. 定义关闭和销毁逻辑
    const closeScan = (result = null) => {
      codeReader.reset(); // 停止摄像头，释放资源
      scanModal.remove();
      if (result) resolve(result);
      else reject(new Error('扫码取消'));
    }

    // 绑定关闭事件
    scanModal.querySelector('.scan-close').addEventListener('click', () => closeScan());

    // 4. 启动摄像头并开始持续解码
    // 'environment' 表示后置摄像头
    const hints = new Map();
    // 显式指定只解码 EAN-13，可以大幅提升识别速度和准确率
    hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.EAN_13]);

    codeReader.decodeFromConstraints(
      {
        video: { 
          facingMode: 'environment',
          focusMode: 'continuous' // 尝试开启连续对焦
        }
      },
      videoElement,
      (result, error) => {
        if (result) {
          // 成功解码
          closeScan(result.text);
        }
        if (error && !(error instanceof ZXing.NotFoundException)) {
          // 忽略没找到条码的异常（因为每一帧都在高频扫描，找不到很正常）
          console.error('扫码出错:', error);
        }
      }
    ).catch((err) => {
      scanModal.remove();
      reject(err);
    });
  })
}