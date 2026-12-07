<script setup>
import {
  useDropZone,
  useFileDialog,
  useObjectUrl,
} from '@vueuse/core'
const dropZoneRef = ref()
const fileData = ref([])
const isImageUrlDialogVisible = ref(false)
const imageUrlInput = ref('')
const { open, onChange } = useFileDialog({ accept: 'image/*',multiple:false })
const setSingleImage = (item) => {
  fileData.value = [item]
}
function onDrop(DroppedFiles) {
  const file = DroppedFiles?.[0]
  if (!file) return
  if (file.type.slice(0, 6) !== 'image/') {
    alert('Only image files are allowed')
    return
  }
  setSingleImage({
    file,
    url: useObjectUrl(file).value ?? '',
    fromUrl: false,
  })
}
onChange(selectedFiles => {
  if (!selectedFiles?.length) return
  const file = selectedFiles[0]
  setSingleImage({
    file,
    url: useObjectUrl(file).value ?? '',
    fromUrl: false,
  })
})
useDropZone(dropZoneRef, onDrop)

const openImageUrlDialog = () => {
  imageUrlInput.value = fileData.value[0]?.fromUrl ? (fileData.value[0].url || '') : ''
  isImageUrlDialogVisible.value = true
}

const applyImageFromUrl = () => {
  const url = (imageUrlInput.value || '').trim()
  if (!/^https?:\/\/.+/i.test(url)) {
    warning.value = 'Ingresa una URL válida que comience con http:// o https://'
    return
  }
  setSingleImage({ file: null, url, fromUrl: true })
  isImageUrlDialogVisible.value = false
  imageUrlInput.value = ''
  warning.value = null
}
const categories = ref([]);
const sucursales = ref([]);
const units = ref([]);
const warehouses = ref([]);

const product = ref({
  title: '',
  sku: '',
  price_general: 0,
  price_company: 0,
  description: '',
  product_categorie_id: '',
  is_gift: 1,
  is_discount: 1,
  max_discount: 0,
  tax_selected: 1,
  importe_iva: 12,
  disponibilidad: 1,
  state: 1,
  warranty_day: 30,
});

const warehouse_stock_id = ref(null);
const unit_stock_id = ref(null);
const stock = ref(0);
const umbral = ref(0);

const sucursale_price_id = ref(null);
const unit_price_id = ref(null);
const type_client_price = ref(null);
const price = ref(0);

const product_warehouses = ref([]);
const product_wallets = ref([]);

const warning_stock = ref(null);
const warning_price = ref(null);
const warning = ref(null);
const error_exits = ref(null);
const success = ref(null);
const skuConfig = ref({
  mode: 'hybrid',
  prefix: 'PRD',
  pad: 6,
  sku_required: false,
  example: 'PRD-000001',
});
const generatingSku = ref(false);
const withVariants = ref(false);
const sizeTypes = ref([]);
const sizeType = ref(null);
const selectedSizes = ref([]);
const customSize = ref('');
const sizeNotice = ref(null);
const sizeNoticeType = ref('success');
const variantWarehouseIds = ref([]);
const variantUnitId = ref(null);
const defaultUmbral = ref(0);
const variantStock = ref({});

const selectedCategory = computed(() => {
  return categories.value.find((item) => item.id == product.value.product_categorie_id) || null;
});
const suggestVariants = computed(() => Boolean(selectedCategory.value?.suggest_variants));
const suggestedSizeType = computed(() => selectedCategory.value?.suggested_size_type || null);
const activeSizeGroups = computed(() => {
  const catalog = sizeTypes.value.find((item) => Number(item.id) === Number(sizeType.value));
  return catalog?.groups || [];
});

watch(sizeType, () => {
  selectedSizes.value = [];
  sizeNotice.value = null;
});

const toggleSize = (label) => {
  if (selectedSizes.value.includes(label)) {
    selectedSizes.value = selectedSizes.value.filter((size) => size !== label);
    return;
  }
  selectedSizes.value = [...selectedSizes.value, label];
};

const normalizeSize = (label) => {
  return /^[A-Za-z]+$/.test(label) ? label.toUpperCase() : label;
};

const addCustomSize = () => {
  const label = normalizeSize((customSize.value || '').trim());
  if (!/^(?=.*[A-Za-z0-9])[A-Za-z0-9.]{1,10}$/.test(label)) {
    sizeNoticeType.value = 'warning';
    sizeNotice.value = 'La talla debe tener hasta 10 caracteres (40, 40.5, 32, S o XL).';
    return;
  }
  if (selectedSizes.value.some((size) => size.toUpperCase() === label.toUpperCase())) {
    sizeNoticeType.value = 'warning';
    sizeNotice.value = `La talla ${label} ya está seleccionada.`;
    customSize.value = '';
    return;
  }
  selectedSizes.value = [...selectedSizes.value, label];
  customSize.value = '';
  sizeNoticeType.value = 'success';
  sizeNotice.value = `Talla ${label} agregada. Van ${selectedSizes.value.length} seleccionadas.`;
};

const config = async() => {
  try {
    const resp = await $api("products/config",{
      method: 'GET',
      onResponseError({response}){
        console.log(response._data.error);
      }
    })
    console.log(resp);
    categories.value = resp.categories;
    sucursales.value = resp.sucursales;
    units.value = resp.units;
    warehouses.value = resp.warehouses;
    if (resp.sku) {
      skuConfig.value = resp.sku;
    }
    if (resp.size_types) {
      sizeTypes.value = resp.size_types;
    }
  } catch (error) { 
    console.log(error);
  }
}

const generateSku = async () => {
  generatingSku.value = true;
  try {
    const categorieId = product.value.product_categorie_id || '';
    const resp = await $api(`products/next-sku?product_categorie_id=${categorieId}`, { method: 'GET' });
    if (resp?.sku) {
      product.value.sku = resp.sku;
    }
  } catch (error) {
    console.log(error);
  } finally {
    generatingSku.value = false;
  }
}

const addStock = () => {
  warning_stock.value = null;
  if(!warehouse_stock_id.value){
    setTimeout(() => {
      warning_stock.value = "Necesitas seleccionar un almacen";
    }, 25);
    return;
  }
  if(!unit_stock_id.value){
    setTimeout(() => {
      warning_stock.value = "Necesitas seleccionar una unidad";
    },25)
    return;
  }
  if(stock.value <= 0){
    setTimeout(() => {
      warning_stock.value = "Necesitas ingresar un stock mayor a 0";
    },25)
    return;
  }
  let IS_DUPLICITY = product_warehouses.value.find((pw) => pw.warehouse_id == warehouse_stock_id.value && pw.unit_id == unit_stock_id.value);
  console.log(IS_DUPLICITY);
  if(IS_DUPLICITY){
    warning_stock.value = "Esta existencia ya existe, agregar una nueva";
    return;
  }
  let WAREHOUSE_SELECTED = warehouses.value.find((warehouse) => warehouse.id == warehouse_stock_id.value);
  let UNIT_SELECTED = units.value.find((unit) => unit.id == unit_stock_id.value);
  product_warehouses.value.unshift({
    warehouse_id: warehouse_stock_id.value,
    warehouse: WAREHOUSE_SELECTED,
    unit_id: unit_stock_id.value,
    unit: UNIT_SELECTED,
    stock: stock.value,
    umbral: umbral.value
  });

  setTimeout(() => {
    warehouse_stock_id.value = '';
    unit_stock_id.value = '';
    stock.value = 0;
    umbral.value = 0;
  }, 25);
}
const deleteStock = (index) => {
  product_warehouses.value.splice(index,1);
}

const addPrice = () => {
  warning_price.value = null;
  if(!unit_price_id.value){
    setTimeout(() => {
      warning_price.value = "Necesitas seleccionar un unidad";
    }, 25);
    return;
  }

  if(!type_client_price.value){
    setTimeout(() => {
      warning_price.value = "Necesitas seleccionar un tipo de cliente";
    }, 25);
    return;
  }

  if(price.value <= 0){
    setTimeout(() => {
      warning_price.value = "Necesitas ingresar un precio mayor a 0";
    }, 25);
    return;
  }

  let IS_DUPLICITY = product_wallets.value.find((pw) => pw.sucursale_id == sucursale_price_id.value && 
                                                            pw.unit_id == unit_price_id.value && 
                                                          pw.type_client == type_client_price.value)
  console.log(product_wallets.value,IS_DUPLICITY);
  if(IS_DUPLICITY){
    warning_price.value = "Ya existe esta configuración de precio, seleccione uno nuevo";
    return;
  }

  let SUCURSAL_SELECTED = sucursales.value.find((sucursale) => sucursale.id == sucursale_price_id.value);
  let UNIT_SELECTED = units.value.find((unit) => unit.id == unit_price_id.value);
  product_wallets.value.unshift({
    type_client: type_client_price.value,
    type_client_name: type_client_price.value == 1 ? 'Cliente Final' : 'Cliente Empresa',
    unit_id: unit_price_id.value,
    unit: UNIT_SELECTED,
    sucursale_id: sucursale_price_id.value,
    sucursale: SUCURSAL_SELECTED,
    price: price.value,
  });

  setTimeout(() => {
    type_client_price.value = '';
    unit_price_id.value = '';
    sucursale_price_id.value = null;
    price.value = 0;
  }, 25);
} 
const deletePrice = (index) => {
  product_wallets.value.splice(index,1);
}

const store = async() => {
  try {
    warning.value = null;error_exits.value = null; success.value = null;
    if(!product.value.title){
      setTimeout(() => {
        warning.value = "Es requerido ingresar un nombre al producto";
      }, 15);
      return;
    }
    if(!product.value.sku && skuConfig.value.sku_required){
      setTimeout(() => {
        warning.value = "Es requerido ingresar el sku del producto";
      }, 15);
      return;
    }
    if(!product.value.price_general){
      setTimeout(() => {
        warning.value = "Es requerido ingresar el precio general del producto";
      }, 15);
      return;
    }
    if(!product.value.price_company){
      setTimeout(() => {
        warning.value = "Es requerido ingresar el precio de tipo empresa al producto";
      }, 15);
      return;
    }
    if(!product.value.description){
      setTimeout(() => {
        warning.value = "Es requerido ingresar una descripción del producto";
      }, 15);
      return;
    }
    if(!product.value.product_categorie_id){
      setTimeout(() => {
        warning.value = "Es requerido seleccionar una categoria para el producto";
      }, 15);
      return;
    }
    if(product.value.importe_iva < 0){
      setTimeout(() => {
        warning.value = "Es requerido ingresar un importe iva mayor a 0 para el producto";
      }, 15);
      return;
    }
    if(product.value.warranty_day < 0){
      setTimeout(() => {
        warning.value = "Es requerido ingresar dias de garantia mayor a 0 para el producto";
      }, 15);
      return;
    }
    // if(fileData.value.length == 0){
    //   setTimeout(() => {
    //     warning.value = "Es requerido agregar una imagen al producto";
    //   }, 15);
    //   return;
    // }
    if(Number(product.value.is_discount) === 2 && product.value.max_discount <= 0){
      setTimeout(() => {
        warning.value = "Es requerido agregar una descuento maximo al producto";
      }, 15);
      return;
    }
    if(withVariants.value){
      if(!sizeType.value){
        setTimeout(() => {
          warning.value = "Elige si el talle es de zapatos o de ropa";
        }, 15);
        return;
      }
      if(selectedSizes.value.length == 0){
        setTimeout(() => {
          warning.value = "Selecciona al menos una talla";
        }, 15);
        return;
      }
      if(variantWarehouseIds.value.length > 0 && !variantUnitId.value){
        setTimeout(() => {
          warning.value = "Elige la unidad del stock inicial de las tallas";
        }, 15);
        return;
      }
    }else if(product_warehouses.value.length == 0){
      setTimeout(() => {
        warning.value = "Es requerido agregar al menos una existencia inicial al producto";
      }, 15);
      return;
    }
    // Precios múltiples opcionales: ventas usan price_general / price_company si no hay wallet

    let formData = new FormData();

    formData.append("title",product.value.title);
    formData.append("sku",product.value.sku);
    formData.append("price_general",product.value.price_general);
    formData.append("price_company",product.value.price_company);
    formData.append("description",product.value.description);
    formData.append("product_categorie_id",product.value.product_categorie_id);
    if (fileData.value.length > 0 && fileData.value[0].file) {
      formData.append("image", fileData.value[0].file);
    } else if (fileData.value.length > 0 && fileData.value[0].fromUrl && fileData.value[0].url) {
      formData.append("imagen", fileData.value[0].url);
    }
    if(withVariants.value){
      const variants = selectedSizes.value.map((size) => ({
        size_label: size,
        warehouses: variantWarehouseIds.value.map((warehouseId) => ({
          warehouse_id: warehouseId,
          unit_id: variantUnitId.value,
          stock: Number(variantStock.value[`${size}|${warehouseId}`] || 0),
          umbral: Number(defaultUmbral.value || 0),
        })),
      }));
      formData.append("product_kind", 2);
      formData.append("size_type", sizeType.value);
      formData.append("variants", JSON.stringify(variants));
      formData.append("product_warehouses", JSON.stringify([]));
    }else{
      formData.append("product_kind", 1);
      formData.append("product_warehouses",JSON.stringify(product_warehouses.value));
    }
    formData.append("product_wallets",JSON.stringify(product_wallets.value));

    // 1 = No, 2 = Sí
    formData.append("is_gift", Number(product.value.is_gift) === 2 ? 2 : 1);
    formData.append("is_discount", Number(product.value.is_discount) === 2 ? 2 : 1);
    if(Number(product.value.is_discount) === 2){
      formData.append("max_discount",product.value.max_discount);
    } else {
      formData.append("max_discount", 0);
    }
    formData.append("tax_selected",product.value.tax_selected);
    formData.append("importe_iva",product.value.importe_iva);
    formData.append("warranty_day",product.value.warranty_day);
    formData.append("disponibilidad",product.value.disponibilidad);
    formData.append("state",product.value.state);

    const resp = await $api("products",{
      method:'POST',
      body:formData,
      onResponseError({response}){
        error_exits.value = response._data.error;
      }
    })
    console.log(resp);

    if(resp.message == 403){
      error_exits.value = resp.message_text;
    }else{
      success.value = "El producto se ha registrado correctamente";
      resetForm();
      // FALTA LIMPIAR LOS CAMPOS
      warning.value = null;
      error_exits.value = null;
      
    }
  } catch (error) {
    console.log(error)
  }
}
const resetForm = () => {
  product.value = {
    title: '',
    sku: '',
    price_general: 0,
    price_company: 0,
    description: '',
    product_categorie_id: '',
    is_gift: 1,
    is_discount: 1,
    max_discount: 0,
    tax_selected: 1,
    importe_iva: 12,
    disponibilidad: 1,
    state: 1,
    warranty_day: 30,
  }
  product_wallets.value = [];
  product_warehouses.value = [];
  fileData.value = [];
  withVariants.value = false;
  sizeType.value = null;
  selectedSizes.value = [];
  customSize.value = '';
  sizeNotice.value = null;
  variantWarehouseIds.value = [];
  variantUnitId.value = null;
  defaultUmbral.value = 0;
  variantStock.value = {};
}
onMounted(() => {
  config();
})
</script>
<template>
  <div>

    <div class="d-flex flex-wrap justify-space-between gap-4 mb-6">
      <div class="d-flex flex-column justify-center">
        <h4 class="text-h4 mb-1">
          💻 Agregar nuevo producto
        </h4>
        <p class="text-body-1 mb-0">
          Pedidos realizados en su tienda
        </p>
      </div>
    </div>

    <VRow>
      <VCol md="8">
        <VCard
          class="mb-6"
          title="Información del producto"
        >
          <VCardText>
            <VRow>
              <VCol cols="12">
                <VTextField
                  label="Nombre del producto"
                  v-model="product.title"
                  placeholder="iPhone 14"
                />
              </VCol>
              <VCol
                cols="12"
                md="4"
              >
                <div class="d-flex gap-2 align-end">
                  <VTextField
                    class="flex-grow-1"
                    label="SKU"
                    v-model="product.sku"
                    :placeholder="skuConfig.sku_required ? 'Obligatorio' : `Vacío = auto (${skuConfig.example})`"
                  />
                  <VBtn
                    v-if="!skuConfig.sku_required"
                    color="primary"
                    variant="tonal"
                    :loading="generatingSku"
                    @click="generateSku"
                  >
                    Generar
                  </VBtn>
                </div>
              </VCol>
              <VCol
                cols="12"
                md="4"
              >
                <VTextField
                  label="Precio (Cliente Final):"
                  v-model="product.price_general"
                  placeholder="GTQ 50"
                />
              </VCol>
              <VCol
                cols="12"
                md="4"
              >
                <VTextField
                  label="Precio (Cliente Empresa):"
                  v-model="product.price_company"
                  placeholder="GTQ 100"
                />
              </VCol>
              <VCol>
                <VLabel class="mb-1">
                  Descripción
                </VLabel>
                <TiptapEditor
                  v-model="product.description"
                  class="border rounded-lg"
                />
              </VCol>
            </VRow>
          </VCardText>
        </VCard>

        <VRow>
          <VCol
            cols="12"
            v-if="warning"
          >
            <VAlert
              closable
              close-label="Close Alert"
              color="warning"
            >
            {{ warning }}
            </VAlert>
          </VCol>
          <VCol
            cols="12"
            v-if="error_exits"
          >
            <VAlert
              closable
              close-label="Close Alert"
              color="error"
            >
            {{ error_exits }}
            </VAlert>
          </VCol>
          <VCol
            cols="12"
            v-if="success"
          >
            <VAlert
              closable
              close-label="Close Alert"
              color="success"
            >
            {{ success }}
            </VAlert>
          </VCol>
        </VRow>

        <!-- 👉 Product Image (opcional) -->
        <VCard class="my-6">
          <VCardItem>
            <template #title>
              Imagen del producto
              <span class="text-body-2 text-disabled ms-2">(opcional)</span>
            </template>
            <template #append>
              <h6
                class="text-h6 text-primary cursor-pointer"
                @click="openImageUrlDialog"
              >
                Agregar desde URL
              </h6>
            </template>
          </VCardItem>

          <VCardText>
            <div class="flex">
              <div class="w-full h-auto relative">
                <div
                  ref="dropZoneRef"
                  class="cursor-pointer"
                  @click="() => open()"
                >
                  <div
                    v-if="fileData.length === 0"
                    class="d-flex flex-column justify-center align-center gap-y-2 pa-12 border-dashed drop-zone"
                  >
                    <VAvatar
                      variant="tonal"
                      color="secondary"
                      rounded
                    >
                      <VIcon icon="ri-upload-2-line" />
                    </VAvatar>
                    <h4 class="text-h4 text-wrap">
                      Arrastra tu imagen aquí
                    </h4>
                    <span class="text-disabled">o</span>

                    <VBtn
                      variant="outlined"
                      size="small"
                    >
                      Buscar imagen
                    </VBtn>
                  </div>

                  <div
                    v-else
                    class="d-flex justify-center align-center gap-3 pa-8 border-dashed drop-zone flex-wrap"
                  >
                    <VRow class="match-height w-100">
                      <template
                        v-for="(item, index) in fileData"
                        :key="index"
                      >
                        <VCol
                          cols="12"
                          sm="4"
                        >
                          <VCard :ripple="false">
                            <VCardText
                              class="d-flex flex-column"
                              @click.stop
                            >
                              <VImg
                                :src="item.url"
                                width="200px"
                                height="150px"
                                class="w-100 mx-auto"
                              />
                              <div
                                v-if="item.file"
                                class="mt-2"
                              >
                                <span class="clamp-text text-wrap">
                                  {{ item.file.name }}
                                </span>
                                <span>
                                  {{ item.file.size / 1000 }} KB
                                </span>
                              </div>
                              <div
                                v-else
                                class="mt-2"
                              >
                                <span class="clamp-text text-wrap text-medium-emphasis">
                                  {{ item.url }}
                                </span>
                              </div>
                            </VCardText>
                            <VCardActions>
                              <VBtn
                                variant="text"
                                block
                                @click.stop="fileData.splice(index, 1)"
                              >
                                Quitar
                              </VBtn>
                            </VCardActions>
                          </VCard>
                        </VCol>
                      </template>
                    </VRow>
                  </div>
                </div>
              </div>
            </div>
          </VCardText>
        </VCard>

        <VDialog
          v-model="isImageUrlDialogVisible"
          max-width="520"
        >
          <VCard title="Agregar imagen desde URL">
            <VCardText>
              <VTextField
                v-model="imageUrlInput"
                label="URL de la imagen"
                placeholder="https://ejemplo.com/foto.jpg"
                autofocus
              />
            </VCardText>
            <VCardActions>
              <VSpacer />
              <VBtn
                variant="text"
                @click="isImageUrlDialogVisible = false"
              >
                Cancelar
              </VBtn>
              <VBtn
                color="primary"
                @click="applyImageFromUrl"
              >
                Usar URL
              </VBtn>
            </VCardActions>
          </VCard>
        </VDialog>

        <VCard
          v-if="withVariants"
          title="Tallas"
          class="mb-6"
        >
          <VCardText>
            <p class="text-body-2 mb-4">
              El precio y la imagen son del modelo. Cada talla tiene su propio stock. Puedes dejar el stock en 0 y cargarlo después con una compra.
            </p>
            <VSelect
              v-model="sizeType"
              :items="sizeTypes"
              item-title="name"
              item-value="id"
              label="Tipo de talle"
              placeholder="Zapatos o ropa"
              class="mb-4"
            />
            <template v-for="group in activeSizeGroups" :key="group.key">
              <div class="text-subtitle-2 mb-2">{{ group.label }}</div>
              <div class="d-flex flex-wrap gap-2 mb-4">
                <VChip
                  v-for="label in group.sizes"
                  :key="`${group.key}-${label}`"
                  :color="selectedSizes.includes(label) ? 'primary' : undefined"
                  :variant="selectedSizes.includes(label) ? 'flat' : 'outlined'"
                  @click="toggleSize(label)"
                >
                  {{ label }}
                </VChip>
              </div>
            </template>
            <VRow class="mb-2">
              <VCol cols="8">
                <VTextField
                  v-model="customSize"
                  label="Otra talla"
                  placeholder="40.5, XL o 32"
                  @keyup.enter="addCustomSize"
                />
              </VCol>
              <VCol cols="4" class="d-flex align-center">
                <VBtn variant="tonal" type="button" @click="addCustomSize">Agregar</VBtn>
              </VCol>
            </VRow>
            <VAlert
              v-if="sizeNotice"
              :type="sizeNoticeType"
              variant="tonal"
              class="mb-4"
            >
              {{ sizeNotice }}
            </VAlert>
            <div v-if="selectedSizes.length" class="mb-4">
              <div class="text-subtitle-2 mb-2">Tallas seleccionadas ({{ selectedSizes.length }})</div>
              <div class="d-flex flex-wrap gap-2">
                <VChip
                  v-for="label in selectedSizes"
                  :key="`selected-${label}`"
                  color="primary"
                  closable
                  @click:close="toggleSize(label)"
                >
                  {{ label }}
                </VChip>
              </div>
            </div>
            <VRow>
              <VCol cols="12" md="6">
                <VSelect
                  v-model="variantWarehouseIds"
                  :items="warehouses"
                  item-title="name"
                  item-value="id"
                  label="Almacenes del stock inicial"
                  multiple
                  chips
                  clearable
                />
              </VCol>
              <VCol cols="12" md="3">
                <VSelect
                  v-model="variantUnitId"
                  :items="units"
                  item-title="name"
                  item-value="id"
                  label="Unidad"
                  clearable
                />
              </VCol>
              <VCol cols="12" md="3">
                <VTextField
                  v-model="defaultUmbral"
                  label="Umbral por talla"
                  type="number"
                  min="0"
                />
              </VCol>
            </VRow>
            <VTable v-if="selectedSizes.length && variantWarehouseIds.length" density="compact">
              <thead>
                <tr>
                  <th>Talla</th>
                  <th v-for="warehouseId in variantWarehouseIds" :key="warehouseId">
                    {{ warehouses.find((item) => item.id == warehouseId)?.name || 'Almacén' }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="size in selectedSizes" :key="size">
                  <td>{{ size }}</td>
                  <td v-for="warehouseId in variantWarehouseIds" :key="`${size}-${warehouseId}`">
                    <VTextField
                      v-model="variantStock[`${size}|${warehouseId}`]"
                      type="number"
                      min="0"
                      density="compact"
                      hide-details
                      placeholder="0"
                    />
                  </td>
                </tr>
              </tbody>
            </VTable>
          </VCardText>
        </VCard>

        <VCard
          v-if="!withVariants"
          title="Existencias"
          class="mb-6"
        >
          <VCardText>
            <VRow>
              <VCol
                cols="3"
                md="3"
              >
                <VSelect
                  :items="warehouses"
                  item-title="name"
                  item-value="id"
                  placeholder="Select"
                  v-model="warehouse_stock_id"
                  label="Almacenes"
                />
              </VCol>
              <VCol
                cols="3"
                md="3"
              >
                <VSelect
                  :items="units"
                  item-title="name"
                  item-value="id"
                  placeholder="Select"
                  v-model="unit_stock_id"
                  label="Unidades"
                />
              </VCol>
              <VCol
                cols="3"
                md="3"
              >
                <VTextField
                  label="Stock"
                  type="number"
                  v-model="stock"
                  placeholder=""
                />
              </VCol>
              <VCol
                cols="2"
                md="2"
              >
                <VTextField
                  label="Umbral"
                  type="number"
                  v-model="umbral"
                  placeholder=""
                />
              </VCol>
              <VCol
                cols="1"
                md="1"
              >
                <VBtn
                  prepend-icon="ri-add-line"
                  @click="addStock()"
                >
                </VBtn>
              </VCol>
              <VCol
                cols="12"
                v-if="warning_stock"
              >
                <VAlert
                  closable
                  close-label="Close Alert"
                  color="warning"
                >
                {{ warning_stock }}
                </VAlert>
              </VCol>
            </VRow>
          </VCardText>
          
          <VCardText>
            <VTable>
              <thead>
                <tr>
                  <th class="text-uppercase">
                    Almacen
                  </th>
                  <th class="text-uppercase">
                    Unidad
                  </th>
                  <th class="text-uppercase">
                    Stock
                  </th>
                  <th class="text-uppercase">
                    Umbral
                  </th>
                  <th class="text-uppercase">
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody>
                  <tr v-for="(product_warehouse, index) in product_warehouses" :key="index">
                    <td>
                      {{ product_warehouse.warehouse.name }}
                    </td>
                    <td>
                      {{ product_warehouse.unit.name }}
                    </td>
                    <td>
                      {{ product_warehouse.stock }}
                    </td>
                    <td>
                      {{ product_warehouse.umbral }}
                    </td>
                    <td>
                      <div class="d-flex gap-1">
                        <!-- <IconBtn
                            size="small"
                            @click="editItem(item)"
                        >
                            <VIcon icon="ri-pencil-line" />
                        </IconBtn> -->
                        <IconBtn
                            size="small"
                            @click="deleteStock(index)"
                        >
                            <VIcon icon="ri-delete-bin-line" />
                        </IconBtn>
                      </div>
                    </td>
                  </tr>
              </tbody>
            </VTable>
          </VCardText>
        </VCard>

        <VCard
          title="Multiples Precios"
          class="mb-6"
        >
          <VCardText>
            <VRow>
              <VCol
                cols="4"
                md="3"
              >
                <VSelect
                  :items="sucursales"
                  item-title="name"
                  item-value="id"
                  placeholder="Select"
                  label="Sucursales"
                  v-model="sucursale_price_id"
                />
              </VCol>
              <VCol
                cols="4"
                md="3"
              >
                <VSelect
                  :items="units"
                  item-title="name"
                  item-value="id"
                  placeholder="Select"
                  label="Unidades"
                  v-model="unit_price_id"
                />
              </VCol>
              <VCol
                cols="4"
                md="3"
              >
                <VSelect
                  :items="[
                    {
                      id: 1,
                      name: 'Cliente Final'
                    },
                    {
                      id: 2,
                      name: 'Cliente Empresa'
                    },
                  ]"
                  item-title="name"
                  item-value="id"
                  placeholder="Select"
                  label="Tipo de cliente"
                  v-model="type_client_price"
                />
              </VCol>
              <VCol
                cols="3"
                md="2"
              >
                <VTextField
                  label="Price"
                  type="number"
                  v-model="price"
                  placeholder=""
                />
              </VCol>
              <VCol
                cols="1"
                md="1"
              >
                <VBtn
                  prepend-icon="ri-add-line"
                  @click="addPrice()"
                >
                </VBtn>
              </VCol>
              <VCol
                cols="12"
                v-if="warning_price"
              >
                <VAlert
                  closable
                  close-label="Close Alert"
                  color="warning"
                >
                {{ warning_price }}
                </VAlert>
              </VCol>
            </VRow>
          </VCardText>
          
          <VCardText>
            <VTable>
              <thead>
                <tr>
                  <th class="text-uppercase">
                    Sucursal
                  </th>
                  <th class="text-uppercase">
                    Unidad
                  </th>
                  <th class="text-uppercase">
                    Tipo de Cliente
                  </th>
                  <th class="text-uppercase">
                    Precio
                  </th>
                  <th class="text-uppercase">
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(product_wallet, index) in product_wallets" :key="index">
                  <td>
                    {{ product_wallet.sucursale ? product_wallet.sucursale.name : '---' }}
                  </td>
                  <td>
                    {{ product_wallet.unit.name }}
                  </td>
                  <td>
                    {{ product_wallet.type_client_name }}
                  </td>
                  <td>
                    {{ product_wallet.price }} GTQ
                  </td>
                  <td>
                    <IconBtn
                      size="small"
                      @click="deletePrice(index)"
                      >
                          <VIcon icon="ri-delete-bin-line" />
                      </IconBtn>
                  </td>
                </tr>
              </tbody>
            </VTable>
          </VCardText>
        </VCard>

      </VCol>
      <VCol
        md="4"
        cols="12"
      >

        <!-- 👉 Organize -->
        <VCard title="Adicionales">
          <VCardText>
            <div class="d-flex flex-column gap-y-5">
              <VSelect
                placeholder="Select"
                label="Categoria"
                :items="categories"
                item-title="name"
                item-value="id"
                v-model="product.product_categorie_id"
              >
              </VSelect>

              <VSwitch
                v-model="withVariants"
                label="Producto con tallas"
                color="primary"
                hide-details
                @update:model-value="(enabled) => { if (enabled && !sizeType && suggestedSizeType) sizeType = suggestedSizeType }"
              />
              <VAlert
                v-if="suggestVariants && !withVariants"
                type="info"
                variant="tonal"
                density="compact"
              >
                Esta categoría suele venderse por talla. Puedes activar el interruptor de arriba.
              </VAlert>

              <div>
                <p class="my-0">¿Regalo?</p>
                <VCheckbox
                  label="SI"
                  v-model="product.is_gift"
                  :true-value="2"
                  :false-value="1"
                />
              </div>

              <div class="d-flex">
                <div>
                  <p class="my-0">¿Tiene Descuento?</p>
                  <VCheckbox
                    label="SI"
                    v-model="product.is_discount"
                    :true-value="2"
                    :false-value="1"
                  />
                </div>
                <div class="ml-5" v-if="product.is_discount == 2">
                  <VTextField
                      label="% de descuento maximo:"
                      type="number"
                      v-model="product.max_discount"
                      placeholder="12%"
                    />
                </div>
              </div>

              <VTextField
                label="Dias de Garantia:"
                type="number"
                v-model="product.warranty_day"
                placeholder="30"
              />

            </div>
          </VCardText>
        </VCard>
        <VCard title="Especificaciones" class="my-5">
          <VCardText>
            <div class="d-flex flex-column gap-y-5">
              <VSelect
                placeholder="Select"
                label="Tipo de Impuesto"
                :items="[
                  {
                    id: 1,
                    title: 'Sujeto a Impuesto',
                  },
                  {
                    id: 2,
                    title: 'Libre de Impuesto',
                  }
                ]"
                item-title="title"
                item-value="id"
                v-model="product.tax_selected"
              >
              </VSelect>
                  
              <VTextField
                label="Importe IVA:"
                type="number"
                v-model="product.importe_iva"
                placeholder="12%"
              />

              <VSelect
                placeholder="Select"
                label="Disponibilidad"
                :items="[
                  {
                    id: 1,
                    title: 'Vender sin Stock'
                  },
                  {
                    id: 2,
                    title: 'No Vender sin Stock'
                  }
                ]"
                item-title="title"
                item-value="id"
                v-model="product.disponibilidad"
              >
              </VSelect>
              <VSelect
                placeholder="Select"
                label="Estado"
                :items="[
                  {
                    id: 1,
                    name: 'Activo'
                  },
                  {
                    id: 2,
                    name: 'Inactivo'
                  }
                ]"
                item-title="name"
                item-value="id"
                v-model="product.state"
              />
            </div>
          </VCardText>
        </VCard>
        <VBtn block @click="store">
          Crear Producto
        </VBtn>

      </VCol>
    </VRow>

  </div>
</template>
<style lang="scss" scoped>
  .drop-zone {
    border: 1px dashed rgba(var(--v-theme-on-surface), 0.12);
    border-radius: 8px;
  }
</style>