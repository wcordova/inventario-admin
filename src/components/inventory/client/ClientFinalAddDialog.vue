<script setup>
const props = defineProps({
  isDialogVisible: {
    type: Boolean,
    required: true,
  },
})

const emit = defineEmits([
  'update:isDialogVisible',
  'addClient'
])

const name = ref('')
const surname = ref('')
const email = ref(null)
const phone = ref(null)
const type_document = ref('NIT')
const n_document = ref('C/F')
const address = ref('Ciudad')
const birth_date = ref(null)
const gender = ref('M')

const warning = ref(null)
const error_exits = ref(null)
const success = ref(null)

const resetFields = () => {
  name.value = ''
  surname.value = ''
  email.value = null
  phone.value = null
  type_document.value = 'NIT'
  n_document.value = 'C/F'
  address.value = 'Ciudad'
  birth_date.value = null
  gender.value = 'M'
}

const store = async () => {
  warning.value = null
  error_exits.value = null
  success.value = null

  if (!name.value) {
    setTimeout(() => { warning.value = 'Se debe llenar el nombre del cliente' }, 50)
    return
  }
  if (!surname.value) {
    setTimeout(() => { warning.value = 'Se debe llenar el apellido del cliente' }, 50)
    return
  }
  if (!n_document.value) {
    setTimeout(() => { warning.value = 'Se debe llenar el n° de documento del cliente' }, 50)
    return
  }

  const data = {
    name: name.value,
    surname: surname.value,
    full_name: `${name.value} ${surname.value}`.trim(),
    email: email.value || null,
    phone: phone.value || null,
    type_document: type_document.value || 'NIT',
    n_document: n_document.value,
    address: address.value || 'Ciudad',
    birth_date: birth_date.value || null,
    gender: gender.value || 'M',
    type_client: 1,
    state: 1,
  }

  try {
    const resp = await $api('clients', {
      method: 'POST',
      body: data,
      onResponseError({ response }) {
        error_exits.value = response._data.error
      },
    })
    if (resp.message == 403) {
      error_exits.value = resp.message_text
    } else {
      emit('addClient', resp.client)
      resetFields()
      onFormReset()
    }
  } catch (error) {
    console.log(error)
  }
}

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
            Agregar Cliente Final
          </h4>
          <p class="text-body-2 text-medium-emphasis mb-0">
            Mínimo: nombre, apellido y documento. El resto es opcional.
          </p>
        </div>

        <VForm
          class="mt-4"
          @submit.prevent="store"
        >
          <VRow>
            <VCol cols="6">
              <VTextField
                v-model="name"
                label="Nombre *"
                placeholder="Walter"
              />
            </VCol>

            <VCol cols="6">
              <VTextField
                v-model="surname"
                label="Apellido *"
                placeholder="Cordova"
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
                placeholder="C/F"
              />
            </VCol>

            <VCol cols="6">
              <VTextField
                v-model="email"
                label="Correo"
                placeholder="micorreo@gmail.com"
              />
            </VCol>

            <VCol cols="6">
              <VTextField
                v-model="phone"
                label="Teléfono"
                placeholder="5555-5555"
              />
            </VCol>

            <VCol cols="6">
              <VRadioGroup
                v-model="gender"
                inline
              >
                <VRadio
                  label="Masculino"
                  value="M"
                />
                <VRadio
                  label="Femenino"
                  value="F"
                />
              </VRadioGroup>
            </VCol>

            <VCol cols="6">
              <VTextField
                v-model="birth_date"
                label="Fecha de nacimiento"
                type="date"
                placeholder="aaaa-mm-dd"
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
