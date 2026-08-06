<!-- <template>
  <div class="page">
    <div class="container">
      <el-card class="card form-card" shadow="always">
        <div class="card-header">
          <h2 class="title">异常修复提交</h2>
          <p class="subtitle">请填写异常商品信息</p>
        </div>

        <el-form label-position="top" class="form" size="large">
          <el-form-item label="流水号">
            <el-input
              v-model="commitData.orderNo"
              placeholder="请输入流水号"
              clearable
              prefix-icon="Postcard"
              @keyup.enter.native="getOrderNo"
            />
          </el-form-item>

          <el-form-item label="商品 SKU">
            <el-input
              v-model="commitData.sku"
              placeholder="请输入 SKU 并回车"
              clearable
              prefix-icon="ShoppingBag"
              @keyup.enter.native="checkSkuName"
            />
          </el-form-item>
          
          <transition name="el-fade-in">
            <div v-if="getShopName" class="shop-name-tag">
              {{ getShopName }}
            </div>
          </transition>

          <div class="switch-group">
            <el-form-item label="修复状态" class="switch-item">
              <el-switch
                v-model="repair"
                active-text="不可修"
                inactive-text="可修"
                inline-prompt
              />
            </el-form-item>
            
            
            <transition name="el-zoom-in-center">
              <el-form-item label="不良类型" v-if="repair" class="switch-item">
                <el-radio-group v-model="badReason">
                  <el-radio value="工艺不良">工艺不良</el-radio>
                  <el-radio value="辅料不良">辅料不良</el-radio>
                  <el-radio value="库内加工">库内加工</el-radio>
                </el-radio-group>
              </el-form-item>
            </transition>
          </div>
          <el-form-item label="厂家编号" v-if="badReason=='工艺不良' || badReason=='辅料不良'">
            <el-autocomplete
              v-model="companyName"
              placeholder="请输入厂家编号"
              :fetch-suggestions="queryCompany"
              clearable
              @select="handleSelect"
            />
          </el-form-item>

          <transition name="el-zoom-in-top">
            <el-form-item v-if="repair" label="不可修原因">
              <el-select v-model="remark1" placeholder="请选择具体原因" clearable class="full-width">
                <el-option label="勾纱" value="勾纱" v-if="badReason=='工艺不良'"/>
                <el-option label="色差" value="色差" v-if="badReason=='工艺不良'"/>
                <el-option label="脏污" value="脏污" v-if="badReason=='工艺不良'"/>
                <el-option label="杂纱" value="杂纱" v-if="badReason=='辅料不良'"/>
                <el-option label="防滑扣不良" value="防滑扣不良" v-if="badReason=='辅料不良'"/>
                <el-option label="少洗唛" value="少洗唛" v-if="badReason=='辅料不良'"/>
                <el-option label="面料破洞" value="面料破洞" v-if="badReason=='辅料不良'"/>

                <el-option label="少拉链" value="少拉链" v-if="badReason=='辅料不良'"/>
                <el-option label="拉链卡" value="拉链卡" v-if="badReason=='辅料不良'"/>
                <el-option label="转换码不良" value="转换码不良" v-if="badReason=='辅料不良'"/>
                <el-option label="鸡眼不良" value="鸡眼不良" v-if="badReason=='辅料不良'"/>
                <el-option label="魔术贴不良" value="魔术贴不良" v-if="badReason=='辅料不良'"/>

                <el-option label="跳针" value="跳针" v-if="badReason=='工艺不良'"/>
                <el-option label="异物" value="异物" v-if="badReason=='工艺不良'"/>
                <el-option label="错码" value="错码" v-if="badReason=='工艺不良'"/>
                <el-option label="断线" value="断线" v-if="badReason=='工艺不良'"/>
                <el-option label="浮线" value="浮线" v-if="badReason=='工艺不良'"/>
                <el-option label="油污" value="油污" v-if="badReason=='工艺不良'"/>
                <el-option label="少欠条" value="少欠条" v-if="badReason=='工艺不良'"/>
                <el-option label="爆口" value="爆口" v-if="badReason=='工艺不良'"/>
                <el-option label="针洞" value="针洞" v-if="badReason=='工艺不良'"/>
                <el-option label="错款" value="错款" v-if="badReason=='工艺不良'"/>

                <el-option label="压包压坏" value="压包损坏" v-if="badReason=='库内加工'"/>
                <el-option label="质检损坏" value="质检损坏" v-if="badReason=='库内加工'"/>


                <el-option label="其他" value="其他" />
              </el-select>
            </el-form-item>
          </transition>

          <transition name="el-zoom-in-top">
            <el-form-item v-if="remark1 === '其他'" label="补充说明">
              <el-input 
                v-model="remark2" 
                placeholder="请详细描述其他原因" 
                type="textarea" 
                :rows="2"
              />
            </el-form-item>
          </transition>

          <el-button
            type="primary"
            size="large"
            class="submit-btn"
            @click="commitOrders"
            round
          >
            提 交 记 录
          </el-button>
          <el-button
            type="primary"
            size="large"
            class="complete-btn"
            @click="completeBadOrders"
            round
          >
            完 成 订 单
          </el-button>
        </el-form>
      </el-card>

      <el-card class="card data-card" shadow="always">
        <template #header>
          <div class="data-header">
            <span>订单详细数据</span>
          </div>
        </template>
        <el-table :data="tableData" border stripe style="width: 100%">
          <el-table-column label="SKU" prop="sku" min-width="120"></el-table-column>
          <el-table-column label="总件数" prop="allNum" align="center"></el-table-column>
          <el-table-column label="未作业" prop="uncompleteNum" align="center"></el-table-column>
          <el-table-column label="可修" prop="isrepairNum" align="center"></el-table-column>
          <el-table-column label="不可修" prop="unrepairNum" align="center"></el-table-column>
        </el-table>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted,watch } from 'vue';
import { useRoute } from 'vue-router';
import axios from 'axios';
import { ElMessage } from 'element-plus';
import { Postcard, ShoppingBag, Shop } from '@element-plus/icons-vue';

const route = useRoute();
const remark1 = ref('');
const remark2 = ref('');
const repair = ref(false);
const badReason = ref(false);

const count = ref(0);
const commitData = ref({
  orderNo: '',
  sku: '',
  createTime: '',
  productNum: 1,
  remark: '',
  cstyle: '',
  orderStatus: '可修',
  companyId: '',
  badReason: '',
});
// const commitData2 = ref([{}]);
const orderDetail = ref([{}]); // 厂家详情

const getShopName = ref('');
const companyData = ref([]);
const companyName = ref('');

const tableData = ref([
   
]);

const getDate = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = date.getHours();
  const minute = date.getMinutes();
  return `${year}-${month}-${day} ${hour}:${minute}`;
};

const getOrderNo = () => {
   axios.post('http://134.175.18.3:8080/api/repair/getRepairOrders', {
    orderNo: commitData.value.orderNo,
  }).then((res) => {
    console.log(res.data.data);
    tableData.value = res.data.data;
  }).catch((error) => {
    console.log('错误状态码:', error.response?.status);
    console.log('错误信息:', error.response?.data.message);
    ElMessage.error(error.response?.data.message);
  });
};

// 提交记录
const commitOrders = () => {
  if (commitData.value.orderNo == '') {
    ElMessage.error('流水号不能为空');
    return;
  }
  commitData.value.orderNo = commitData.value.orderNo.trim();
  if (commitData.value.sku == '') {
    ElMessage.error('SKU不能为空');
    return;
  }
  commitData.value.sku = commitData.value.sku.trim();


  if (badReason.value) {
    commitData.value.badReason = badReason.value;
  }

  if (repair.value) {
    commitData.value.orderStatus = '不可修';
    if(remark1.value == null || remark1.value == ''){
      ElMessage.error('请选择不可修原因');
      return;
    }
  } else {
    commitData.value.orderStatus = '可修';
    commitData.value.badReason = '';
    remark1.value = '';
    remark2.value = '';
  }

  commitData.value.remark = `${remark1.value}-${remark2.value}`;
  commitData.value.companyId = orderDetail.value[0].companyId;
  console.log(commitData.value);
  axios
    .post('http://134.175.18.3:8080/api/repair/commitBadOrders', commitData.value, {
      headers: { 'Content-Type': 'application/json;' },
    })
    .then((res) => {
      ElMessage.success(`提交成功！`);
      getOrderNo();
    })
    .catch((error) => {
      console.log('错误状态码:', error.response?.status);
      console.log('错误信息:', error.response?.data.message);
      ElMessage.error(error.response?.data.message);
    });
};

//完成订单
const completeBadOrders = () => {
    if(commitData.value.orderNo == '' && tableData.value.length == 0){
         ElMessage.error('未识别到订单');
         return;
    }
    const allUncompleteNum = tableData.value.reduce((acc, cur) => {
      return acc + cur.uncompleteNum;
    }, 0);
    if (allUncompleteNum > 0) {
      ElMessage.error('还有未作业的订单，请先作业后再完成');
      return;
    } 
    axios.post('http://134.175.18.3:8080/api/repair/completeBadOrders', {
      orderNo: commitData.value.orderNo,
      statusTime: getDate(),
    }).then((res) => {
      ElMessage.success(`订单完成！`);
      commitData.value.orderNo = '';
      commitData.value.sku = '';
      remark1.value = '';
      remark2.value = '';
    }).catch((error) => {
      console.log('错误状态码:', error.response?.status);
      console.log('错误信息:', error.response?.data.message);
      ElMessage.error(error.response?.data.message);
    });
};

// 查询sku名称
const checkSkuName = () => {
  commitData.value.productNum = 1;
  commitData.value.companyId = '';
  commitData.value.remark = '';
  companyName.value = '';
  getShopName.value = '';
  count.value = 0;
  axios
    .post(
      'http://134.175.18.3:8080/api/Orders/getSkuName',
      { sku: commitData.value.sku },
      { headers: { 'Content-Type': 'application/json;' } }
    )
    .then((res) => {
      // console.log(res.data);
      getShopName.value = res.data.data.shopName;
    })
    .catch((error) => {
      console.log('错误状态码:', error.response?.status);
      console.log('错误信息:', error.response?.data.message);
      ElMessage.error(error.response?.data.message);
    });
};

watch(() => badReason.value,
  
  (newVal, oldVal) => {
      remark1.value = '';
      remark2.value = '';
  
  }
);

//开局查询商家
const getCompany = async () => {
        try {
            const res = await axios.get('http://134.175.18.3:8083/api/backgoods/checkCompany',
                {headers: {'Content-Type': 'application/json;charset=UTF-8'}}
            );
            companyData.value = res.data.data || [];
            // console.log('获取厂家数据成功:', companyData.value);
        } catch (err) {
            console.error('获取厂家数据失败:', err);
        }
    };

// 用于el-autocomplete的查询函数
const queryCompany = (queryString, callback) => {
    // 如果没有数据，先加载
    if (companyData.value.length === 0) {
        getCompany().then(() => {
            filterAndCallback(queryString, callback);
        });
    } else {
        filterAndCallback(queryString, callback);
    }
};

// 过滤并回调结果
const filterAndCallback = (queryString, callback) => {
    const suggestions = companyData.value
        .filter(item => {
            // 根据companyName字段进行过滤
            return item && item.companyShortEn && 
                    item.companyShortEn.toLowerCase().includes(queryString.toLowerCase());
        })
        .map(item => ({
            // 设置value为companyName用于显示，同时保留原始数据
            value: `${item.companyShortEn} - ${item.companyName}`, // 显示
            companyId: item.companyId,
            companyCode: item.companyCode,
            companyName: item.companyName,
            companyShortEn: item.companyShortEn
        }));
    
    callback(suggestions);
};

// 处理选择事件
const handleSelect = (item) => {
    orderDetail.value[0].companyName = item.value;
    orderDetail.value[0].companyId = item.companyId;
    orderDetail.value[0].companyShortEn = item.companyShortEn;
    // 打印选中项的companyId
    console.log('选中项的company:', orderDetail.value[0]);
};
  
  // 组件挂载时获取数据
  onMounted(() => {
      getCompany();
  });


</script>

<style scoped>
.page {
  min-height: 98vh;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  background-color: #f0f2f5; 
  background-image: radial-gradient(#e1e6eb 1px, transparent 1px);
  background-size: 20px 20px;
  padding: 40px 20px; 
  box-sizing: border-box;
}

.container {
  display: flex;
  gap: 30px;
  align-items: flex-start;
  flex-wrap: wrap; 
  justify-content: center;
  max-width: 1200px;
  width: 100%;
}

.card {
  border-radius: 12px;
  border: none;
  background: #ffffff;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.card:hover {
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.08);
}

.form-card {
  width: 450px;
  flex-shrink: 0;
}

.data-card {
  flex: 1;
  min-width: 300px;
  max-width: 600px;
}

.card-header {
  text-align: center;
  margin-bottom: 20px;
}

.title {
  font-size: 26px;
  font-weight: 700;
  color: #303133;
  margin: 0 0 5px 0;
  letter-spacing: 1px;
}

.subtitle {
  font-size: 14px;
  color: #909399;
  margin: 0;
}

/* 表单样式优化 */
.form {
  padding: 0 10px;
}

/* SKU 后的商品名标签 */
.shop-name-tag {
  background: #ecf5ff;
  border: 1px solid #d9ecff;
  color: #409eff;
  border-radius: 6px;
  padding: 10px 15px;
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.switch-group {
  display: flex;
  gap: 20px;
  background: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.switch-item {
  margin-bottom: 0 !important;
  flex: 1;
}

.full-width {
  width: 100%;
}

.submit-btn {
  width: 48%;
  height: 50px;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 4px;
  margin-top: 10px;
  background: linear-gradient(135deg, #409eff 0%, #2a73c9 100%);
  border: none;
  box-shadow: 0 4px 10px rgba(64, 158, 255, 0.3);
  transition: all 0.3s;
}
.complete-btn {
  width: 48%;
  height: 50px;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 4px;
  margin-top: 10px;
  background: linear-gradient(135deg, #6abec9 0%, #57c8cc 100%);
  border: none;
  box-shadow: 0 4px 10px rgba(64, 158, 255, 0.3);
  transition: all 0.3s;
}

.submit-btn:hover {
  transform: scale(1.02);
  box-shadow: 0 6px 15px rgba(64, 158, 255, 0.4);
}

.submit-btn:active {
  transform: scale(0.98);
}

::v-deep(.el-form-item__label) {
  font-weight: 600;
  color: #606266;
}

::v-deep(.el-input__wrapper) {
  box-shadow: 0 0 0 1px #dcdfe6 inset !important;
  border-radius: 8px;
  padding: 8px 11px;
}

::v-deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #c0c4cc inset !important;
}

::v-deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #409eff inset !important;
}

/* 数据表头 */
.data-header {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .container {
    flex-direction: column;
    align-items: center;
  }
  .form-card, .data-card {
    width: 100%;
    max-width: 100%;
  }
  .page {
      padding-top: 20px;
  }
}
</style> -->