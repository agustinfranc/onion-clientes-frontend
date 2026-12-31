<template>
  <div>
    <div class="my-2">
      <div class="text-h6">App Link</div>
      <a :href="`https://onion.ar/${commerce.name}`" target="_blank"
        >onion.ar/{{ commerce.name }}</a
      >
    </div>

    <v-row>
      <v-col cols="12" sm="4">
        <v-img
          v-if="!parseSelectedFileAvatar"
          lazy-src="https://picsum.photos/id/11/10/6"
          :src="commerce.avatar_dirname"
          class="rounded"
        ></v-img>
        <v-img
          v-else
          lazy-src="https://picsum.photos/id/11/10/6"
          :src="parseSelectedFileAvatar"
          class="rounded"
        ></v-img>
        <input
          ref="fileInputAvatar"
          class="mt-3 v-btn v-btn--block v-btn--contained theme--dark v-size--small accent"
          type="file"
          accept="image/*"
          style="display: none"
          @change="changeAvatar"
        />
      </v-col>

      <v-col cols="12" sm="8">
        <v-img
          v-if="!parseSelectedFileCover"
          lazy-src="https://picsum.photos/id/11/10/6"
          :src="commerce.cover_dirname"
          class="rounded"
        ></v-img>
        <v-img
          v-else
          lazy-src="https://picsum.photos/id/11/10/6"
          :src="parseSelectedFileCover"
          class="rounded"
        ></v-img>
        <input
          ref="fileInputCover"
          class="mt-3 v-btn v-btn--block v-btn--contained theme--dark v-size--small accent"
          type="file"
          accept="image/*"
          style="display: none"
          @change="changeCover"
        />
      </v-col>

      <v-col cols="12" sm="4">
        <v-btn block color="accent" @click="$refs.fileInputAvatar.click()">{{
          $t('dashboard.commerce.editAvatar')
        }}</v-btn>
      </v-col>

      <v-col cols="12" sm="8">
        <v-btn block color="accent" @click="$refs.fileInputCover.click()">{{
          $t('dashboard.commerce.editCover')
        }}</v-btn>
      </v-col>

      <v-col cols="12">
        <v-form
          ref="form"
          v-model="valid"
          lazy-validation
          @submit.prevent="submit"
        >
          <v-text-field
            v-model="fullname"
            :rules="nameRules"
            label="Name"
          ></v-text-field>

          <v-btn
            :disabled="submitting || (!hasPendingImage && !valid)"
            :loading="submitting"
            color="success"
            class="mr-4"
            type="submit"
          >
            {{ $t('save') }}
          </v-btn>
        </v-form>
      </v-col>
    </v-row>
  </div>
</template>

<script>
// Doc: https://vuetifyjs.com/en/components/forms

import { mapState, mapActions } from 'vuex'

export default {
  data: () => ({
    fullname: '',
    selectedFileAvatar: null,
    selectedFileCover: null,
    parseSelectedFileAvatar: '',
    parseSelectedFileCover: '',
    valid: true,
    submitting: false,
    nameRules: [
      (v) => !!v || 'Name is required',
      (v) => (v && v.length <= 50) || 'Name must be less than 50 characters',
      (v) => (v && v.length >= 2) || 'Name must be at least 2 characters',
    ],
  }),

  computed: {
    ...mapState(['commerce']),

    hasPendingImage() {
      return Boolean(this.selectedFileAvatar || this.selectedFileCover)
    },
  },

  watch: {
    commerce: {
      immediate: true,
      handler(newCommerce, oldCommerce) {
        if (!newCommerce || typeof newCommerce !== 'object') return

        this.fullname = newCommerce.fullname || ''

        if (!oldCommerce || newCommerce.id !== oldCommerce.id) {
          this.clearPendingFiles()
        }

        this.$nextTick(() => {
          if (this.$refs.form) {
            this.$refs.form.resetValidation()
            this.valid = true
          }
        })
      },
    },
  },

  beforeDestroy() {
    this.clearPendingFiles()
  },

  methods: {
    ...mapActions(['toggleSnackbar']),

    clearPendingFiles() {
      if (this.parseSelectedFileAvatar) {
        URL.revokeObjectURL(this.parseSelectedFileAvatar)
      }
      if (this.parseSelectedFileCover) {
        URL.revokeObjectURL(this.parseSelectedFileCover)
      }
      this.selectedFileAvatar = null
      this.selectedFileCover = null
      this.parseSelectedFileAvatar = ''
      this.parseSelectedFileCover = ''
      if (this.$refs.fileInputAvatar) this.$refs.fileInputAvatar.value = ''
      if (this.$refs.fileInputCover) this.$refs.fileInputCover.value = ''
    },

    async submit() {
      if (!this.commerce || !this.commerce.id) return

      const hadPendingImage = this.hasPendingImage
      const fullnameChanged =
        (this.fullname || '') !== (this.commerce.fullname || '')

      if (fullnameChanged && this.$refs.form && !this.$refs.form.validate()) {
        return
      }

      if (!hadPendingImage && !fullnameChanged) {
        if (this.$refs.form && !this.$refs.form.validate()) return
      }

      this.submitting = true

      try {
        let updatedCommerce = this.commerce

        if (hadPendingImage) {
          const fd = new FormData()

          if (this.selectedFileAvatar) {
            fd.append(
              'avatar',
              this.selectedFileAvatar,
              this.selectedFileAvatar.name
            )
          }

          if (this.selectedFileCover) {
            fd.append(
              'cover',
              this.selectedFileCover,
              this.selectedFileCover.name
            )
          }

          const uploadRes = await this.$axios.post(
            `api/auth/commerces/${this.commerce.id}/upload`,
            fd
          )

          if (uploadRes && uploadRes.data) {
            updatedCommerce = uploadRes.data
            this.$store.dispatch('saveCommerce', updatedCommerce)
          }

          this.clearPendingFiles()
          this.toggleSnackbar({ text: this.$t('submitImage') })
        }

        if (fullnameChanged || !hadPendingImage) {
          const res = await this.$axios.$put(
            `api/auth/commerces/${this.commerce.id}`,
            {
              ...updatedCommerce,
              fullname: this.fullname,
            }
          )

          this.$store.dispatch('saveCommerce', res)
          this.toggleSnackbar({ text: this.$t('dashboard.commerce.submit') })
        }
      } catch (error) {
        this.toggleSnackbar({
          text: error.response?.data?.message ?? this.$t('error'),
          color: 'red accent-4',
        })
      } finally {
        this.submitting = false
      }
    },

    changeAvatar(event) {
      const file = event.target.files && event.target.files[0]
      if (!file) return

      if (this.parseSelectedFileAvatar) {
        URL.revokeObjectURL(this.parseSelectedFileAvatar)
      }
      this.selectedFileAvatar = file
      this.parseSelectedFileAvatar = URL.createObjectURL(file)
    },

    changeCover(event) {
      const file = event.target.files && event.target.files[0]
      if (!file) return

      if (this.parseSelectedFileCover) {
        URL.revokeObjectURL(this.parseSelectedFileCover)
      }
      this.selectedFileCover = file
      this.parseSelectedFileCover = URL.createObjectURL(file)
    },
  },
}
</script>
