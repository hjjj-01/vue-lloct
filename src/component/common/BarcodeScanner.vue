<template>
  <el-dialog v-model="visible" title="扫描条形码" width="min(92vw, 480px)" destroy-on-close @closed="stop">
    <div class="scanner">
      <video ref="video" class="video" autoplay playsinline muted />
      <div class="scan-frame"></div>
      <p>请将二维码或条形码对准取景框</p>
    </div>
    <template #footer><el-button @click="close">取消</el-button></template>
  </el-dialog>
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { BrowserMultiFormatReader } from '@zxing/browser'

const props = defineProps({ modelValue: Boolean })
const emit = defineEmits(['update:modelValue', 'scan'])
const visible = ref(props.modelValue)
const video = ref(null)
let reader
let controls

watch(() => props.modelValue, value => {
  visible.value = value
  if (value) nextTick(start)
})
watch(visible, value => emit('update:modelValue', value))

const start = async () => {
  try {
    reader = new BrowserMultiFormatReader()
    controls = await reader.decodeFromConstraints(
      { video: { facingMode: { ideal: 'environment' } }, audio: false },
      video.value,
      result => {
        if (!result) return
        emit('scan', result.getText())
        close()
      }
    )
  } catch (error) {
    ElMessage.error('无法打开摄像头，请检查浏览器权限')
    close()
  }
}

const stop = () => {
  controls?.stop()
  controls = null
  reader?.reset()
  reader = null
}

const close = () => {
  stop()
  visible.value = false
}

onBeforeUnmount(stop)
</script>

<style scoped>
.scanner { position: relative; overflow: hidden; min-height: 280px; background: #111; text-align: center; }
.video { display: block; width: 100%; min-height: 280px; object-fit: cover; }
.scan-frame { position: absolute; top: 50%; left: 50%; width: 70%; height: 120px; transform: translate(-50%, -50%); border: 2px solid #67c23a; box-shadow: 0 0 0 9999px rgb(0 0 0 / 35%); pointer-events: none; }
.scanner p { position: absolute; bottom: 8px; width: 100%; color: #fff; }
</style>
