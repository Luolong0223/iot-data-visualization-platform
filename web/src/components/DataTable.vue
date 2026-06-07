<template>
  <div class="data-table-wrapper">
    <div v-if="showFilter" class="filter-bar">
      <slot name="filter" />
    </div>
    <el-table
      :data="data"
      v-loading="loading"
      stripe
      border
      style="width: 100%"
      @sort-change="handleSortChange"
    >
      <slot />
    </el-table>
    <div class="pagination-bar">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  data: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
  loading: { type: Boolean, default: false },
  showFilter: { type: Boolean, default: true },
  defaultPageSize: { type: Number, default: 20 }
})

const emit = defineEmits(['page-change', 'sort-change'])

const currentPage = ref(1)
const pageSize = ref(props.defaultPageSize)

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  emitPageChange()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  emitPageChange()
}

const handleSortChange = ({ prop, order }) => {
  emit('sort-change', { field: prop, order })
}

const emitPageChange = () => {
  emit('page-change', { page: currentPage.value, pageSize: pageSize.value })
}

const refresh = () => {
  emitPageChange()
}

defineExpose({ refresh, currentPage, pageSize })
</script>

<style scoped>
.data-table-wrapper {
  background: #fff;
  padding: 16px;
  border-radius: 4px;
}
.filter-bar {
  margin-bottom: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.pagination-bar {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
