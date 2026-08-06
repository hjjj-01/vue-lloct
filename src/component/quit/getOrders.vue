<template>
    <div id="box">
       <h2>电脑取单</h2>
        <div>订单号</div>
        <div>
            <el-input v-model="commitData[0].orderNo" placeholder="请扫描完整订单号或输入订单后四位" ></el-input>
        </div>
        
        <div>
            <span class="number">请输入工作号</span>
        </div>
        <div>
            <span class="number2">
                <el-input v-model="fenzi" placeholder="分工作" @input="validateNumber2('fenzi')"></el-input>
                <!-- <el-checkbox-group v-model="fenzi">
                    <el-checkbox v-model="fenzi" label="1">1</el-checkbox>
                    <el-checkbox v-model="fenzi" label="2">2</el-checkbox>
                    <el-checkbox v-model="fenzi" label="3">3</el-checkbox>
                    <el-checkbox v-model="fenzi" label="4">4</el-checkbox>
                </el-checkbox-group> -->
            </span>
            <span class="number2">
                <el-input v-model="fenmu" placeholder="总工作" @input="validateNumber2('fenmu')"></el-input>
            </span>
        </div>
       <div>取单人员</div>
        <div>
            <el-input v-model="commitData[0].person" placeholder="请输入取单人员姓名" ></el-input>
        </div>  
        <div>取单部门
            <el-radio-group v-model="radio">
                <el-radio value="质检" size="large">质检</el-radio>
                <el-radio value="压包" size="large">压包</el-radio>
                <el-radio value="打包" size="large">打包</el-radio>
            </el-radio-group>
        </div>
        


        <el-button type="primary" @click="getOrdersSecond">取单</el-button><br/>
        <el-button type="primary" @click="getOrdersSecondAll">整单取走</el-button><br/>
        <el-button type="primary" @click="getOrdersSecond2">补检取单</el-button><br/>
        
       <!-- <div> -->
        <!-- <el-input v-model="commitData[0].productNum" @input="validateNumber2('productNum')" v-show="MulnumShow" placeholder="请输入多货数量"></el-input> -->
        <!-- <el-button type="primary" @click="setMulgoods">多货异常</el-button> -->
       <!-- </div> -->

      
    </div>
</template>
<script setup>
    import { ref } from 'vue';
    import { useRoute } from 'vue-router';
    import axios from 'axios';
    import { ElMessage } from 'element-plus';
    // import upload from './upload.vue';

    const route = useRoute();
    const MulnumShow = ref(false);
    const commitData = ref([
        {
            orderNo:'',
            halforderNo:'',
            workNo:'',
            orderStatus:'',
            person:localStorage.getItem('person') || '',
            statusTime:'',
            MulNum:"",
            productNum:0,
        }
    ])

    const fenzi = ref([]);
    const fenmu = ref("");
    const radio = ref(localStorage.getItem('radioDate') || '质检');
    const getDate = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours();
        const minute = date.getMinutes();
        
        return `${year}-${month}-${day} ${hour}:${minute}`;
    }
    

    // 取单
    const getOrdersSecond = () => {
        if(commitData.value[0].orderNo.length === 0){
            ElMessage.error('订单号不能为空');
        }else if(commitData.value[0].orderNo.length === 4){
            commitData.value[0].halforderNo = commitData.value[0].orderNo;
        }
        
        if(fenzi.value.length === 0 || fenmu.value.length === 0){
            ElMessage.error('未输入工作号');
            return;
        }
        
        if(commitData.value[0].person.length === 0){
            ElMessage.error('取单人员不能为空');
            return;
        }
        if(radio.value === "质检"){
            commitData.value[0].orderStatus = "质检中";
        }else if(radio.value === "压包"){
            commitData.value[0].orderStatus = "压包中";
        }else if(radio.value === "打包"){
            commitData.value[0].orderStatus = "打包中";
        }else{
            ElMessage.error('请选择取单部门');
            return
        }
        localStorage.setItem('person',commitData.value[0].person);
        localStorage.setItem('radioDate',radio.value);
        
        commitData.value[0].workNo =fenzi.value+"/"+fenmu.value;
        commitData.value[0].statusTime = getDate();
        console.log(commitData.value[0]);
        axios.post('http://134.175.18.3:8080/api/Orders/getOrdersSecond',commitData.value[0],
            {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            ElMessage.success('取单成功,祝您作业顺利！');

        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }
    const getOrdersSecondAll = () => {
        if(commitData.value[0].orderNo.length === 0){
            ElMessage.error('订单号不能为空');
        }else if(commitData.value[0].orderNo.length === 4){
            commitData.value[0].halforderNo = commitData.value[0].orderNo;
        }
        
        
        if(commitData.value[0].person.length === 0){
            ElMessage.error('取单人员不能为空');
            return;
        }
        if(radio.value === "质检"){
            commitData.value[0].orderStatus = "质检中";
        }else if(radio.value === "压包"){
            commitData.value[0].orderStatus = "压包中";
        }else if(radio.value === "打包"){
            commitData.value[0].orderStatus = "打包中";
        }else{
            ElMessage.error('请选择取单部门');
            return
        }
        localStorage.setItem('person',commitData.value[0].person);
        localStorage.setItem('radioDate',radio.value);
        
        commitData.value[0].statusTime = getDate();
        console.log(commitData.value[0]);
        axios.post('http://134.175.18.3:8080/api/Orders/getOrdersSecondAll',commitData.value[0],
            {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            ElMessage.success('取单成功,祝您作业顺利！');

        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }
     const getOrdersSecond2 = () => {
        if(commitData.value[0].orderNo.length === 0){
            ElMessage.error('订单号不能为空');
        }else if(commitData.value[0].orderNo.length === 4){
            commitData.value[0].halforderNo = commitData.value[0].orderNo;
        }
        
        
        
        if(commitData.value[0].person.length === 0){
            ElMessage.error('取单人员不能为空');
            return;
        }
        if(radio.value === "质检"){
            commitData.value[0].orderStatus = "质检中";
        }else if(radio.value === "压包"){
            commitData.value[0].orderStatus = "压包中";
        }else if(radio.value === "打包"){
            commitData.value[0].orderStatus = "打包中";
        }else{
            ElMessage.error('请选择取单部门');
            return
        }
        localStorage.setItem('person',commitData.value[0].person);
        localStorage.setItem('radioDate',radio.value);
        
        commitData.value[0].workNo ="补检单";
        commitData.value[0].statusTime = getDate();
        console.log(commitData.value[0]);
        axios.post('http://134.175.18.3:8080/api/Orders/getOrdersSecond',commitData.value[0],
            {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            ElMessage.success('取单成功,祝您作业顺利！');

        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }



    const validateNumber2 = (type) => {
        if (type === 'fenzi') {
            fenzi.value = fenzi.value.replace(/[^\d]/g, '');
        } else if (type === 'fenmu') {
            fenmu.value = fenmu.value.replace(/[^\d]/g, '');
        }else if(type === 'productNum'){
            commitData.value[0].productNum = commitData.value[0].productNum.replace(/[^\d]/g, '');
        }
    };

    const setMulgoods = () => {
        if(commitData.value[0].orderNo == ""){
            ElMessage.error('订单号不能为空');
            return
        }
        if(commitData.value[0].person == ""){
            ElMessage.error('取单人员不能为空');
            return
        }
        if(MulnumShow.value==false){
            MulnumShow.value = true;
        }else{
            commitData.value[0].statusTime = getDate();
            console.log(commitData.value[0]);
            axios.post('http://134.175.18.3:8080/api/Orders/setMulgoods',commitData.value[0],
            {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            ElMessage.success('多货异常提交成功');
            commitData.value[0].productNum = "";
            MulnumShow.value = false;
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
        }
    }

  

</script>
<style scoped>
    #box{
        text-align: center;
        background-color: rgb(204, 214, 214);
        padding: 10px;
        border-radius: 10px;
    }
    #box > div{
        margin-top: 15px;
    }
    .el-button{
        width:40%;
        margin-top: 10px;
        /* margin-bottom: 20px; */
    }
    .el-input{
        width: 86%;
    }
   
    .number2{
        display: inline-block;
        width: 40%;
    }
     .number2 > .el-input{
        width: 70%;
    }
    .number{
        width: 60%;
        display: inline-block;

    }
    
</style>
