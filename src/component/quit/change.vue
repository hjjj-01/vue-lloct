<template>
  <div class="container">
    <div class="card">
      <h2 class="title">转换</h2>

      

      <div class="form-group">
        <label class="label">转化前</label>
        <textarea rows="5" placeholder="请输入要转换的单号..." class="textarea" v-model="textarea"></textarea>
      </div>
        <div class="form-group">
            <label class="label">转化后</label>
            <input type="text"  class="input" v-model="input" />
        </div>
      <div class="btn-group">
        <button class="btn" @click="change">转化并复制</button>
      </div>
    </div>
  </div>
</template>
<script setup>
    import { ref } from 'vue';
    import { ElMessage } from 'element-plus';

    const textarea = ref('');
    const input = ref('');
    const change =async () => {
        input.value = textarea.value.trim().split('\n').join(';');
        try{
            const temp = document.createElement('textarea');
            temp.value = input.value;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
            ElMessage.success('复制成功');
        }catch(err){
            ElMessage.error('复制失败');
            console.error(err);
        }
       
   }
</script>
<style scoped>
/* 页面整体布局 */
.container {
  min-height: 95vh;
  width: 98%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #dbeafe, #e0e7ff);
  font-family: "Microsoft YaHei", sans-serif;
}

/* 卡片容器 */
.card {
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
  padding: 32px;
  width: 100%;
  max-width: 420px;
  box-sizing: border-box;
}

/* 标题 */
.title {
  text-align: center;
  font-size: 22px;
  color: #374151;
  margin-bottom: 24px;
}

/* 表单组 */
.form-group {
  margin-bottom: 20px;
}

/* 标签 */
.label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: #4b5563;
}

/* 输入框 */
.input,
.textarea {
  width: 100%;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 14px;
  outline: none;
  box-sizing: border-box;
  transition: all 0.2s ease;
}

/* 聚焦高亮 */
.input:focus,
.textarea:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.2);
}

/* 禁止拖拽大小改变 */
.textarea {
  resize: none;
}

/* 按钮区域 */
.btn-group {
  text-align: center;
}

/* 按钮 */
.btn {
  background: #6366f1;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 10px 24px;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s ease;
}

/* 按钮悬停效果 */
.btn:hover {
  background: #4f46e5;
  box-shadow: 0 4px 10px rgba(99, 102, 241, 0.3);
}
</style>
