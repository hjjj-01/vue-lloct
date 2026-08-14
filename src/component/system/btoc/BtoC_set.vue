<template>
  <div class="page-container">
    <el-row :gutter="20">
      <el-col :xs="24" :sm="24" :md="10" :lg="8">
        <el-card class="box-card form-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><EditPen /></el-icon>
              <span>C单异常提交</span>
            </div>
          </template>

          <div class="form-body">
            <div class="form-item">
              <label>商品 SKU</label>
              <el-input v-model="commitData[0].sku" placeholder="请扫描或输入SKU" clearable></el-input>
            </div>

            <div class="form-item">
              <label>异常数量</label>
              <el-input v-model="commitData[0].productNum" type="number" placeholder="请输入数量"></el-input>
            </div>

            <div class="form-item">
              <label>备注</label>
              <el-input v-model="commitData[0].remark" placeholder="请输入备注（选填）" clearable></el-input>
            </div>

            <div class="form-item">
              <label>异常类型</label>
              <el-radio-group v-model="radio" class="custom-radio-group">
                <el-radio value="不良C" border>不良C</el-radio>
                <el-radio value="不良B" border>不良B</el-radio>
                <el-radio value="少货" border>少货</el-radio>
                <el-radio value="错色错码" border>错色</el-radio>
                <el-radio value="错款" border>错款</el-radio>
                <el-radio value="错码" border>错码</el-radio>
              </el-radio-group>
            </div>

            <div class="form-item">
              <label>优先级</label>
              <el-radio-group v-model="radioUrgent">
                <el-radio-button value="正常">正常</el-radio-button>
                <el-radio-button value="加急">加急</el-radio-button>
              </el-radio-group>
            </div>

            <el-button type="primary" class="submit-btn" @click="getOrdersSecond" :loading="loading">
              提交异常
            </el-button>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="24" :md="14" :lg="16">
        <el-card class="box-card table-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><List /></el-icon>
              <span>缺货记录列表</span>
              <el-tag type="info" class="refresh-tag">每60秒自动刷新</el-tag>
            </div>
          </template>

          <el-table :data="tableData" border stripe highlight-current-row height="calc(100vh - 250px)">
            <el-table-column label="#" type="index" width="60" align="center"/>
            <el-table-column label="商品SKU" prop="sku" width="200" show-overflow-tooltip/>
            <el-table-column label="需求" prop="productNum" width="80" align="center"/>
            <el-table-column label="已拣" prop="commitNum" width="80" align="center"/>
            <el-table-column label="作业员" prop="personJH" width="100" align="center"/>
            <el-table-column label="状态" width="100" align="center">
              <template #default="scope">
                <el-tag :type="scope.row.complete === '已完成' ? 'success' : 'warning'">
                  {{ scope.row.complete }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>
<script setup>
    import { ref,onMounted,onUnmounted } from 'vue';
    import axios from 'axios';
    import { ElMessage } from 'element-plus';
    // import upload from './upload.vue';
    onMounted(() => {
        getLackGoods();
        interval = setInterval(() => {
            getLackGoods();
        }, 60000);
    });
    onUnmounted(() => {
        clearInterval(interval);
        interval = null;
    });
    let interval = null;
    const commitData = ref([
        {
            sku:'',
            person:localStorage.getItem('person') || '',
            createTime:'',
            productNum:'',
            // storage:"",
            orderStatus:'',
            complete:'未完成',
            cstyle:'',
            urgent:'',
            remark:''
        }
    ])
    const stockData = ref([]);
    const tableData = ref([]);
    const loading = ref(false);
    const radio = ref('');
    const radioUrgent = ref('正常');
    const getDate = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours();
        const minute = date.getMinutes();
        
        return `${year}-${month}-${day} ${hour}:${minute}`;
    }
    let lastClickTime = 0; // 防止重复点击
    

    // 建单
    const getOrdersSecond = () => {
        if (loading.value) {
            return;
        }

        const now = Date.now();
    
        if (now - lastClickTime < 1000) {  // 小于1秒
            ElMessage.error('操作过于频繁，页面已封锁，请刷新页面');
            // 可选择彻底禁用页面交互
            document.body.style.pointerEvents = 'none';
            document.body.style.opacity = '0.5';
            return;
        }
        lastClickTime = now; // 更新时间戳




        if(commitData.value[0].sku == ""){
            ElMessage.error('SKU不能为空');
            return
        }
        commitData.value[0].sku = commitData.value[0].sku.trim();

        if(radio.value == ''){
            ElMessage.error('异常类型不能为空');
            return;
        }
        if(commitData.value[0].productNum == ""){
            ElMessage.error('异常数量不能为空');
            return;
        }

        commitData.value[0].cstyle = radio.value;
        commitData.value[0].urgent = radioUrgent.value;
        
        localStorage.setItem('person',commitData.value[0].person);
        
        commitData.value[0].createTime = getDate();
        console.log(commitData.value[0]);
        loading.value = true;
        axios.post('/api/Corders/setCorders',commitData.value[0],
            {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            ElMessage.success('提交成功，请等候拣货人员补检');
            commitData.value[0].storage = '';
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data?.message || '提交失败，请稍后重试');
        })
        .finally(() => {
            loading.value = false;
        })
    }
    //获取缺货信息
    const getLackGoods = () => {
        axios.get('/api/Corders/getLackGoods',{
            headers: {'Content-Type': 'application/json;'}
        })
        .then(res => {
            console.log(res.data.data);
            console.log(1)
            tableData.value = res.data.data;
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data?.message || '缺货记录加载失败');
        })
    }

    

</script>
<style scoped>
/* 页面背景 */
.page-container {
  min-height: 100vh;
  background-color: #f0f2f5;
  padding: 20px;
}

/* 卡片头部样式 */
.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: bold;
  font-size: 20px;
}

.refresh-tag {
  margin-left: auto;
  font-size: 12px;
}

/* 表单布局 */
.form-body {
  display: flex;
  flex-direction: column;
  height: 660px;
  gap: 20px;
  padding: 10px 0;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
}

.form-item label {
  font-size: 18px;
  font-weight: 600;
  color: #606266;
}

/* 覆盖 Element Plus 样式以匹配你的大字体需求 */
.form-card :deep(.el-input__inner) {
  height: 48px;
  font-size: 18px;
}

.custom-radio-group {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.custom-radio-group :deep(.el-radio) {
  margin-right: 0;
  height: auto;
  padding: 10px 15px;
}

.custom-radio-group :deep(.el-radio__label) {
  font-size: 16px !important;
}

/* 提交按钮 */
.submit-btn {
  width: 100%;
  height: 55px;
  font-size: 22px;
  font-weight: bold;
  letter-spacing: 2px;
  margin-top: 20px;
  border-radius: 8px;
}

/* 表格卡片高度适配 */
.table-card {
  height: 100%;
  width: 650px;
}

:deep(.el-table) {
  font-size: 16px;
}

/* 手机端适配调整 */
@media (max-width: 768px) {
  .page-container {
    padding: 10px;
  }
  .form-card {
    margin-bottom: 20px;
  }
}
</style>
