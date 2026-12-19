<script setup>
import { reactive,ref } from 'vue';
import { useOrders } from '../stores/orders.js';
const emit=defineEmits(['created']);const store=useOrders();
const form=reactive({productName:'',quantity:null,dueDate:''});const busy=ref(false),error=ref('');
async function submit(){busy.value=true;error.value='';try{await store.create({...form});Object.assign(form,{productName:'',quantity:null,dueDate:''});emit('created');}catch(e){error.value=e.message;}finally{busy.value=false;}}
</script>
<template><section class="panel" aria-labelledby="form-title"><h2 id="form-title">Create production order</h2><form @submit.prevent="submit"><div class="form-grid"><label>Product name<input v-model.trim="form.productName" required maxlength="120" placeholder="e.g. Steel bracket"></label><label>Quantity<input v-model.number="form.quantity" type="number" required min="1" max="1000000000" step="1" placeholder="100"></label><label>Due date<input v-model="form.dueDate" type="date" required></label><button class="primary" :disabled="busy" type="submit">{{busy?'Creating…':'Create order'}}</button></div><p v-if="error" role="alert" class="error">{{error}}</p></form></section></template>
