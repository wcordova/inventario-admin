<script setup>
const props = defineProps({
  product: {
    type: Object,
    required: true,
  },
  warehouses: {
    type: Array,
    default: () => [],
  },
  units: {
    type: Array,
    default: () => [],
  },
  sizeTypes: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['changed', 'size-type'])

const sizeType = ref(props.product?.size_type || null)
watch(() => props.product?.size_type, (value) => {
  sizeType.value = value || null
})

const sizeGroups = computed(() => {
  const catalog = props.sizeTypes.find((item) => Number(item.id) === Number(sizeType.value))
  return catalog?.groups || []
})

const onSizeType = (value) => {
  sizeType.value = value
  emit('size-type', value)
}

const sizeLabel = ref('')
const sku = ref('')
const umbral = ref(0)
const warehouseId = ref(null)
const unitId = ref(null)
const stock = ref(0)
const warning = ref(null)
const errorMessage = ref(null)
const success = ref(null)
const saving = ref(false)
const removingId = ref(null)
const highlightedId = ref(null)
const localVariants = ref([])

watch(() => props.product?.variants, (value) => {
  localVariants.value = Array.isArray(value) ? [...value] : []
}, { immediate: true, deep: true })

const variants = computed(() => localVariants.value)

const takenLabels = computed(() => {
  return new Set(variants.value.map((variant) => String(variant.size_label || '').toUpperCase()))
})

const isTaken = (label) => takenLabels.value.has(String(label || '').toUpperCase())

const stockOf = (variant) => {
  return (variant.warehouses || []).reduce((sum, row) => sum + Number(row.stock || 0), 0)
}

const resetFeedback = () => {
  warning.value = null
  errorMessage.value = null
  success.value = null
}

const focusFeedback = async () => {
  await nextTick()
  document.getElementById('variant-feedback')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}

const pickSize = (label) => {
  resetFeedback()
  sizeLabel.value = label
  if (isTaken(label)) {
    warning.value = `La talla ${label} ya está en este modelo.`
  }
}

const addVariant = async () => {
  resetFeedback()
  const label = (sizeLabel.value || '').trim()
  if (!/^(?=.*[A-Za-z0-9])[A-Za-z0-9.]{1,10}$/.test(label)) {
    warning.value = 'La talla debe tener hasta 10 caracteres (40, 40.5, 32, S o XL).'
    focusFeedback()
    return
  }
  if (isTaken(label)) {
    warning.value = `La talla ${label} ya está en este modelo.`
    focusFeedback()
    return
  }
  if ((warehouseId.value || unitId.value || Number(stock.value) > 0) && (!warehouseId.value || !unitId.value)) {
    warning.value = 'Para cargar stock inicial elige almacén y unidad.'
    focusFeedback()
    return
  }

  const warehouses = warehouseId.value && unitId.value
    ? [{
        warehouse_id: warehouseId.value,
        unit_id: unitId.value,
        stock: Number(stock.value || 0),
        umbral: Number(umbral.value || 0),
      }]
    : []

  saving.value = true
  try {
    const resp = await $api(`products/${props.product.id}/variants`, {
      method: 'POST',
      body: {
        size_label: label,
        sku: sku.value,
        warehouses,
      },
    })
    if (Number(resp?.message) === 403) {
      errorMessage.value = resp.message_text || 'No se pudo agregar la talla.'
      return
    }
    const created = resp?.variant
    if (created?.id) {
      localVariants.value = [...localVariants.value.filter((item) => item.id !== created.id), created]
      highlightedId.value = created.id
    }
    success.value = `Talla ${label} agregada.`
    sizeLabel.value = ''
    sku.value = ''
    stock.value = 0
    emit('changed')
  } catch (error) {
    errorMessage.value = error?.data?.message_text || 'No se pudo agregar la talla.'
  } finally {
    saving.value = false
    focusFeedback()
  }
}

const closeVariant = async (variant, deactivate) => {
  resetFeedback()
  removingId.value = variant.id
  const path = deactivate
    ? `products/${props.product.id}/variants/${variant.id}/deactivate`
    : `products/${props.product.id}/variants/${variant.id}`
  try {
    const resp = await $api(path, { method: deactivate ? 'POST' : 'DELETE' })
    if (Number(resp?.message) === 403) {
      errorMessage.value = resp.message_text || 'No se pudo quitar la talla.'
      return
    }
    if (resp.result === 'deactivated') {
      localVariants.value = localVariants.value.map((item) => (
        item.id === variant.id ? { ...item, state: 0 } : item
      ))
      success.value = `Talla ${variant.size_label} desactivada.`
    } else {
      localVariants.value = localVariants.value.filter((item) => item.id !== variant.id)
      success.value = `Talla ${variant.size_label} eliminada.`
    }
    emit('changed')
  } catch (error) {
    errorMessage.value = error?.data?.message_text || 'No se pudo quitar la talla.'
  } finally {
    removingId.value = null
    focusFeedback()
  }
}
</script>

<template>
  <VCard
    title="Tallas"
    class="mb-6"
  >
    <VCardText>
      <p class="text-body-2 mb-4">
        El precio y la imagen de este modelo aplican a todas las tallas. El stock vive en cada talla.
      </p>
      <VSelect
        :model-value="sizeType"
        :items="sizeTypes"
        item-title="name"
        item-value="id"
        label="Tipo de talle"
        class="mb-4"
        @update:model-value="onSizeType"
      />
      <template v-for="group in sizeGroups" :key="group.key">
        <div class="text-subtitle-2 mb-2">{{ group.label }}</div>
        <div class="d-flex flex-wrap gap-2 mb-4">
          <VChip
            v-for="label in group.sizes"
            :key="`${group.key}-${label}`"
            :color="isTaken(label) ? 'primary' : undefined"
            :variant="isTaken(label) ? 'flat' : 'outlined'"
            @click="pickSize(label)"
          >
            {{ label }}
          </VChip>
        </div>
      </template>
      <div class="text-subtitle-2 mb-2">
        Tallas del modelo
      </div>
      <div
        v-if="variants.length"
        class="d-flex flex-wrap gap-2 mb-4"
      >
        <VChip
          v-for="variant in variants"
          :key="`current-${variant.id}`"
          :color="highlightedId === variant.id ? 'success' : (Number(variant.state) === 0 ? undefined : 'primary')"
          :variant="Number(variant.state) === 0 ? 'outlined' : 'flat'"
          size="small"
        >
          {{ variant.size_label }}
        </VChip>
      </div>
      <p
        v-else
        class="text-body-2 text-medium-emphasis mb-4"
      >
        Este modelo todavía no tiene tallas.
      </p>

      <VTable
        v-if="variants.length"
        density="compact"
        class="mb-6"
      >
        <thead>
          <tr>
            <th>Talla</th>
            <th>SKU</th>
            <th>Stock</th>
            <th>Estado</th>
            <th />
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="variant in variants"
            :key="variant.id"
            :class="{ 'variant-row-new': highlightedId === variant.id }"
          >
            <td>{{ variant.size_label }}</td>
            <td>{{ variant.sku }}</td>
            <td>
              <div
                v-for="row in variant.warehouses"
                :key="row.id"
              >
                {{ row.warehouse?.name || 'Almacén' }}: {{ row.stock }}
                <span v-if="row.unit?.name">({{ row.unit.name }})</span>
              </div>
              <span v-if="!variant.warehouses?.length">{{ stockOf(variant) }}</span>
            </td>
            <td>{{ Number(variant.state) === 0 ? 'Inactiva' : 'Activa' }}</td>
            <td class="text-no-wrap">
              <VBtn
                v-if="Number(variant.state) !== 0"
                size="small"
                variant="text"
                color="warning"
                :loading="removingId === variant.id"
                @click="closeVariant(variant, true)"
              >
                Desactivar
              </VBtn>
              <VBtn
                size="small"
                variant="text"
                color="error"
                :loading="removingId === variant.id"
                @click="closeVariant(variant, false)"
              >
                Quitar
              </VBtn>
            </td>
          </tr>
        </tbody>
      </VTable>

      <div class="text-subtitle-2 mb-3">
        Agregar talla
      </div>
      <VRow>
        <VCol
          cols="12"
          md="3"
        >
          <VTextField
            v-model="sizeLabel"
            label="Talla"
            placeholder="42"
          />
        </VCol>
        <VCol
          cols="12"
          md="3"
        >
          <VTextField
            v-model="sku"
            label="SKU (opcional)"
            placeholder="Se genera del modelo"
          />
        </VCol>
        <VCol
          cols="12"
          md="3"
        >
          <VTextField
            v-model="umbral"
            label="Umbral"
            type="number"
            min="0"
          />
        </VCol>
        <VCol
          cols="12"
          md="3"
        >
          <VTextField
            v-model="stock"
            label="Stock inicial"
            type="number"
            min="0"
          />
        </VCol>
        <VCol
          cols="12"
          md="4"
        >
          <VSelect
            v-model="warehouseId"
            :items="warehouses"
            item-title="name"
            item-value="id"
            label="Almacén"
            clearable
          />
        </VCol>
        <VCol
          cols="12"
          md="4"
        >
          <VSelect
            v-model="unitId"
            :items="units"
            item-title="name"
            item-value="id"
            label="Unidad"
            clearable
          />
        </VCol>
        <VCol
          cols="12"
          md="4"
          class="d-flex align-center"
        >
          <VBtn
            color="primary"
            type="button"
            :loading="saving"
            :disabled="saving"
            @click="addVariant"
          >
            Agregar talla
          </VBtn>
        </VCol>
      </VRow>
      <div
        id="variant-feedback"
        class="mt-2"
      >
        <VAlert
          v-if="warning"
          type="warning"
          variant="tonal"
        >
          {{ warning }}
        </VAlert>
        <VAlert
          v-if="errorMessage"
          type="error"
          variant="tonal"
        >
          {{ errorMessage }}
        </VAlert>
        <VAlert
          v-if="success"
          type="success"
          variant="tonal"
        >
          {{ success }}
        </VAlert>
      </div>
    </VCardText>
  </VCard>
</template>

<style scoped>
.variant-row-new {
  background: rgba(var(--v-theme-success), 0.16);
}
</style>
