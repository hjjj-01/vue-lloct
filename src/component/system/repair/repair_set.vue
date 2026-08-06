<template>
  <div class="page">
    <el-card class="card" shadow="hover">
      <div class="card-header">
        <h2 class="title">异常修复提交</h2>
      </div>
      <div class="card-body">
        <el-form label-position="top" class="form">

        <!-- 异常来源 -->
        <el-form-item label="异常来源">
          <el-radio-group v-model="commitData.cstyle" size="large">
            <el-radio-button label="C单" />
            <el-radio-button label="佰新" />
            <el-radio-button label="预包" />
            <el-radio-button label="库内" />
            <el-radio-button label="自有" />
          </el-radio-group>
        </el-form-item>

        <!-- SKU -->
        <el-form-item label="商品 SKU">
          <el-input
            v-model="commitData.sku"
            placeholder="请输入 SKU"
            clearable
            @keyup.enter.native="checkSkuName"
          />
        </el-form-item>

        <!-- 店铺名 -->
        <div v-if="getShopName" class="shop-name">
          {{ getShopName }}
        </div>

        <!-- 厂家编号 -->
        <el-form-item label="厂家编号">
          <el-autocomplete
            v-model="companyName"
            placeholder="请输入厂家编号"
            :fetch-suggestions="queryCompany"
            clearable
            @select="handleSelect"
          />
        </el-form-item>

        <!-- 是否不可修 -->
        <el-form-item label="是否不可修">
          <el-switch
            v-model="repair"
            active-text="不可修"
            inactive-text="可修"
          />
        </el-form-item>
        <el-form-item label="是否不可修" v-if="repair">
          <el-switch
            v-model="badReason"
            active-text="工艺不良"
            inactive-text="辅料不良"
          />
        </el-form-item>

        <!-- 不可修原因 -->
        <el-form-item v-if="repair" label="不可修原因">
          <el-select v-model="remark1" placeholder="请选择原因"  clearable>
            <el-option label="勾纱" value="勾纱" v-if="badReason"/>
            <el-option label="色差" value="色差" v-if="badReason"/>
            <el-option label="脏污" value="脏污" v-if="badReason"/>
            <el-option label="杂纱" value="杂纱" v-if="!badReason"/>
            <el-option label="防滑扣不良" value="防滑扣不良" v-if="!badReason"/>
            <el-option label="少洗唛" value="少洗唛" v-if="!badReason"/>
            <el-option label="面料破洞" value="面料破洞" v-if="!badReason"/>

            <el-option label="少拉链" value="少拉链" v-if="!badReason"/>
            <el-option label="拉链卡" value="拉链卡" v-if="!badReason"/>
            <el-option label="转换码不良" value="转换码不良" v-if="!badReason"/>
            <el-option label="鸡眼不良" value="鸡眼不良" v-if="!badReason"/>
            <el-option label="魔术贴不良" value="魔术贴不良" v-if="!badReason"/>


            <el-option label="跳针" value="跳针" v-if="badReason"/>
            <el-option label="异物" value="异物" v-if="badReason"/>
            <el-option label="错码" value="错码" v-if="badReason"/>
            <el-option label="断线" value="断线" v-if="badReason"/>
            <el-option label="浮线" value="浮线" v-if="badReason"/>
            <el-option label="油污" value="油污" v-if="badReason"/>
            <el-option label="少欠条" value="少欠条" v-if="badReason"/>
            <el-option label="爆口" value="爆口" v-if="badReason"/>
            <el-option label="针洞" value="针洞" v-if="badReason"/>
            <el-option label="错款" value="错款" v-if="badReason"/>

            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>

        <el-form-item v-if="remark1 === '其他'" label="补充说明">
          <el-input v-model="remark2" placeholder="请输入其他原因" />
        </el-form-item>

        <!-- 提交 -->
        <el-button
          type="primary"
          size="large"
          class="submit-btn"
          @click="getOrdersSecond"
        >
          完 成
        </el-button>
        
        </el-form>
      </div>
    </el-card>
  </div>
</template>

<script setup>
    import { ref,onMounted,onUnmounted } from 'vue';
    import { useRoute } from 'vue-router';
    import axios from 'axios';
    import { ElMessage } from 'element-plus';

    const route = useRoute();
    const remark1 = ref('');
    const remark2 = ref('');
    const repair = ref(false);
    const badReason = ref(false);

    const count = ref(0);
    const commitData = ref(
        {
            sku:'',
            createTime:'',
            productNum:1,
            remark:'',
            cstyle:'',
            orderStatus:'可修',//是否可修
            companyId:'',
            badReason:'',
        }
    )
    const commitData2 = ref([{}]);
    const orderDetail = ref([{}]);

    const getShopName = ref('');
    const companyData = ref([]);
    const companyName = ref('');
    
    const getDate = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours();
        const minute = date.getMinutes();
        
        return `${year}-${month}-${day} ${hour}:${minute}`;
    }
    

    // 建单
    const getOrdersSecond = () => {
        if(commitData.value.sku == ""){
            ElMessage.error('SKU不能为空');
            return
        }
        commitData.value.sku = commitData.value.sku.trim();


        if(commitData.value.cstyle == ""){
            ElMessage.error('异常来源不能为空');
            return;
        }
        commitData.value.createTime = getDate();
        
        commitData.value.companyId = orderDetail.value[0].companyId;

        if(badReason.value){
            commitData.value.badReason = '工艺不良';
        }else{
            commitData.value.badReason = '辅料不良';
        }

        if(repair.value){
            commitData.value.orderStatus = '不可修';
        }else{
            commitData.value.orderStatus = '可修';
            remark1.value = '';
            remark2.value = ''
            commitData.value.badReason = '';
        }
        
        commitData.value.remark = `${remark1.value}-${remark2.value}`;
        console.log(commitData.value);
        axios.post('http://134.175.18.3:8080/api/repair/setOrders',commitData.value,
            {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            count.value ++ ;
            ElMessage.success(`此SKU提交${count.value}次`);
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
        
    }
    //查询sku名称
    const checkSkuName = () => {
        commitData.value.productNum = 1;
        commitData.value.companyId = '';    
        commitData.value.remark = '';
        companyName.value = '';
        getShopName.value = '';
        count.value = 0;
        axios.post('http://134.175.18.3:8080/api/Orders/getSkuName',{sku:commitData.value.sku}
            ,{headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            console.log(res.data);
            getShopName.value = res.data.data.shopName;

         })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }
    //开局查询商家
    const getCompany = async () => {
            try {
                const res = await axios.get('http://134.175.18.3:8083/api/backgoods/checkCompany',
                    {headers: {'Content-Type': 'application/json;charset=UTF-8'}}
                );
                companyData.value = res.data.data || [];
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
                return item && item.companyId && 
                        item.companyId.toLowerCase().includes(queryString.toLowerCase());
            })
            .map(item => ({
                // 设置value为companyName用于显示，同时保留原始数据
                value: `${item.companyId} - ${item.companyName}`, // 显示
                companyId: item.companyId,
                companyCode: item.companyCode,
                companyName: item.companyName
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
  height: 95vh;
  min-width: 100vw;
  display: flex;
  justify-content: center;
  align-items: start;
  background: #f5f7fa;
  padding: 20px;
}

.card {
  width: 480px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.card-header {
  padding: 24px;
  text-align: center;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.title {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: #303133;
}

.card-body {
  padding: 24px;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.shop-name {
  text-align: center;
  font-size: 15px;
  color: #409eff;
  font-weight: 500;
  padding: 10px 14px;
  background: rgba(64, 158, 255, 0.08);
  border-radius: 8px;
  border: 1px solid rgba(64, 158, 255, 0.15);
}

.submit-btn {
  width: 100%;
  height: 44px;
  font-size: 16px;
  font-weight: 500;
  border-radius: 10px;
  margin-top: 8px;
  transition: all 0.3s ease;
}

.submit-btn:hover {
  opacity: 0.9;
}

::v-deep(.el-form-item) {
  margin-bottom: 0;
}

::v-deep(.el-form-item__label) {
  font-size: 14px;
  font-weight: 500;
  color: #606266;
  padding-bottom: 6px;
}

::v-deep(.el-input__inner) {
  font-size: 14px;
  height: 40px;
  border-radius: 8px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  background: rgba(255, 255, 255, 0.6);
  transition: all 0.3s ease;
}

::v-deep(.el-input__inner:focus) {
  border-color: #909399;
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.05);
  background: rgba(255, 255, 255, 0.9);
}

::v-deep(.el-select .el-input__inner) {
  font-size: 14px;
  height: 40px;
  border-radius: 8px;
}

::v-deep(.el-autocomplete) {
  font-size: 14px;
}

::v-deep(.el-autocomplete .el-input__inner) {
  height: 40px;
  border-radius: 8px;
}

::v-deep(.el-radio-button__inner) {
  font-size: 13px;
  padding: 8px 14px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.5);
  border-color: rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
}

::v-deep(.el-radio-button:first-child .el-radio-button__inner) {
  border-radius: 6px 0 0 6px;
}

::v-deep(.el-radio-button:last-child .el-radio-button__inner) {
  border-radius: 0 6px 6px 0;
}

::v-deep(.el-radio-button__orig-radio:checked + .el-radio-button__inner) {
  background: #303133;
  border-color: #303133;
  color: #fff;
}

::v-deep(.el-switch) {
  margin-top: 4px;
}

::v-deep(.el-switch__label) {
  font-size: 13px;
  color: #606266;
}

::v-deep(.el-switch__label--left) {
  margin-right: 10px;
}

::v-deep(.el-switch__label--right) {
  margin-left: 10px;
}

::v-deep(.el-switch__core) {
  width: 48px;
  height: 26px;
  border-radius: 13px;
  background: rgba(0, 0, 0, 0.1);
}

::v-deep(.el-switch__core::after) {
  width: 22px;
  height: 22px;
  border-radius: 50%;
}

::v-deep(.el-switch.is-active .el-switch__core) {
  background: #303133;
}

::v-deep(.el-select-dropdown__item) {
  font-size: 13px;
  padding: 8px 14px;
}

::v-deep(.el-select-dropdown__item.hover) {
  background: rgba(0, 0, 0, 0.04);
}

::v-deep(.el-select-dropdown__item.selected) {
  color: #303133;
}

::v-deep(.el-input__suffix) {
  right: 10px;
}

::v-deep(.el-input__clear) {
  font-size: 12px;
}

::v-deep(.el-form-item__error) {
  font-size: 12px;
  padding-top: 4px;
}

@media (max-width: 520px) {
  .card {
    width: 100%;
    border-radius: 12px;
  }
  
  .card-header {
    padding: 20px 16px;
  }
  
  .title {
    font-size: 20px;
  }
  
  .card-body {
    padding: 20px 16px;
  }
  
  ::v-deep(.el-radio-button__inner) {
    font-size: 12px;
    padding: 6px 10px;
  }
}
</style>
