<script setup>
const props = defineProps({
  isDialogVisible: {
    type: Boolean,
    required: true,
  },
  clientSelected: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits([
  'update:isDialogVisible',
  'editClient',
])

const full_name = ref('')
const email = ref(null)
const phone = ref(null)
const type_document = ref('NIT')
const n_document = ref('C/F')
const address = ref(null)
const birth_date = ref(null)
const type_client = ref(2)
const state = ref(1)

const warning = ref(null)
const error_exits = ref(null)
const success = ref(null)

const update = async () => {
  warning.value = null
  error_exits.value = null
  success.value = null

  if (!full_name.value) {
    setTimeout(() => { warning.value = 'Se debe llenar el nombre de la empresa' }, 50)
    return
  }
  if (!n_document.value) {
    setTimeout(() => { warning.value = 'Se debe llenar el n° de documento de la empresa' }, 50)
    return
  }

  const data = {
    full_name: full_name.value,
    email: email.value || null,
    phone: phone.value || null,
    type_document: type_document.value || 'NIT',
    n_document: n_document.value,
    address: address.value || 'Ciudad',
    birth_date: birth_date.value || null,
    type_client: type_client.value || 2,
    state: state.value,
  }

  try {
    const resp = await $api(`clients/${props.clientSelected.id}`, {
      method: 'PATCH',
      body: data,
      onResponseError({ response }) {
        error_exits.value = response._data.error
      },
    })
    if (resp.message == 403) {
      error_exits.value = resp.message_text
    } else {
      success.value = 'El cliente se ha editado correctamente'
      emit('editClient', resp.client)
    }
  } catch (error) {
    console.log(error)
  }
}

onMounted(() => {
  full_name.value = props.clientSelected.full_name
  email.value = props.clientSelected.email
  phone.value = props.clientSelected.phone
  type_document.value = props.clientSelected.type_document || 'NIT'
  n_document.value = props.clientSelected.n_document || 'C/F'
  address.value = props.clientSelected.address || 'Ciudad'
  birth_date.value = props.clientSelected.birth_date || null
  type_client.value = props.clientSelected.type_client || 2
  state.value = props.clientSelected.state
})

const onFormReset = () => {
  emit('update:isDialogVisible', false)
}

const dialogVisibleUpdate = val => {
  emit('update:isDialogVisible', val)
}
</script>

<template>
  <VDialog
    max-width="650"
    :model-value="props.isDialogVisible"
    @update:model-value="dialogVisibleUpdate"
  >
    <VCard class="pa-sm-11 pa-3">
      <DialogCloseBtn
        variant="text"
        size="default"
        @click="onFormReset"
      />

      <VCardText class="pt-5">
        <div class="text-center pb-6">
          <h4 class="text-h4 mb-2">
            Editar Cliente Empresa
          </h4>
        </div>

        <VForm
          class="mt-4"
          @submit.prevent="update"
        >
          <VRow>
            <VCol cols="12">
              <VTextField
                v-model="full_name"
                label="Nombre de la Empresa *"
              />
            </VCol>
            <VCol cols="6">
              <VSelect
                v-model="type_document"
                :items="['NIT', 'DPI', 'PASAPORTE']"
                label="Tipo de documento *"
                eager
              />
            </VCol>
            <VCol cols="6">
              <VTextField
                v-model="n_document"
                label="N° Documento *"
              />
            </VCol>
            <VCol cols="6">
              <VTextField
                v-model="email"
                label="Correo"
              />
            </VCol>
            <VCol cols="6">
              <VTextField
                v-model="phone"
                label="Teléfono"
              />
            </VCol>
            <VCol cols="6">
              <VTextField
                v-model="birth_date"
                label="Fecha de aniversario"
                type="date"
                placeholder="aaaa-mm-dd"
              />
            </VCol>
            <VCol cols="6">
              <VSelect
                v-model="state"
                :items="[
                  { name: 'Activo', id: 1 },
                  { name: 'Inactivo', id: 2 },
                ]"
                item-title="name"
                item-value="id"
                label="Estado"
                eager
              />
            </VCol>
            <VCol cols="12">
              <VTextarea
                v-model="address"
                label="Dirección"
                rows="2"
              />
            </VCol>

            <VCol
              v-if="warning"
              cols="12"
            >
              <VAlert
                closable
                color="warning"
              >
                {{ warning }}
              </VAlert>
            </VCol>
            <VCol
              v-if="error_exits"
              cols="12"
            >
              <VAlert
                closable
                color="error"
              >
                {{ error_exits }}
              </VAlert>
            </VCol>
            <VCol
              v-if="success"
              cols="12"
            >
              <VAlert
                closable
                color="success"
              >
                {{ success }}
              </VAlert>
            </VCol>

            <VCol
              cols="12"
              class="d-flex flex-wrap justify-center gap-4"
            >
              <VBtn type="submit">
                Guardar
              </VBtn>
              <VBtn
                color="secondary"
                variant="outlined"
                @click="onFormReset"
              >
                Cancelar
              </VBtn>
            </VCol>
          </VRow>
        </VForm>
      </VCardText>
    </VCard>
  </VDialog>
</template>
