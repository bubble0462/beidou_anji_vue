<template>
  <el-dialog v-model="visible" title="下发北斗短报文" width="400px" @close="$emit('close')">
    <el-form label-position="top">
      <el-form-item label="接收终端">
        <el-input :value="deviceLabel" disabled />
      </el-form-item>
      <el-form-item label="报文内容">
        <el-input type="textarea" v-model="content" rows="4" placeholder="请输入要发送给海上设备的文本内容..." />
      </el-form-item>
    </el-form>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" @click="handleSend">发射入轨 🚀</el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  modelValue: Boolean,
  deviceLabel: String
})

const emit = defineEmits(['update:modelValue', 'close', 'send'])

const visible = ref(false)
const content = ref('')

watch(() => props.modelValue, (val) => {
  visible.value = val
  if (val) content.value = ''
})

watch(visible, (val) => {
  emit('update:modelValue', val)
})

const handleSend = () => {
  if (!content.value.trim()) return
  emit('send', content.value)
  visible.value = false
}
</script>
