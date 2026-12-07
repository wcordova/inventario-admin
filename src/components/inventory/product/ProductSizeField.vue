<script setup>
const props = defineProps({
  product: {
    type: Object,
    default: null,
  },
})

const model = defineModel()

const options = computed(() => {
  return (props.product?.variants || [])
    .filter((variant) => Number(variant.state) !== 0)
    .map((variant) => ({
      ...variant,
      label: variant.size_label ? `Talla ${variant.size_label}` : variant.title,
    }))
})

const visible = computed(() => Number(props.product?.product_kind) === 2)

watch(() => props.product?.id, () => {
  model.value = null
})
</script>

<template>
  <VSelect
    v-if="visible"
    v-model="model"
    :items="options"
    item-title="label"
    return-object
    label="Talla"
    placeholder="Elige la talla"
    variant="underlined"
    class="mt-2"
  />
</template>
