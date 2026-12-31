import Vue from 'vue'
import Vuex, { Store } from 'vuex'
import Vuetify from 'vuetify'
import { mount, createLocalVue } from '@vue/test-utils'
import CommerceForm from '@/components/Forms/CommerceForm.vue'

Vue.use(Vuetify)

const localVue = createLocalVue()
localVue.use(Vuex)

describe('CommerceForm.vue', () => {
  let vuetify
  let axiosMock
  let saveCommerceSpy
  let toggleSnackbarSpy

  beforeEach(() => {
    vuetify = new Vuetify()
    saveCommerceSpy = jest.fn()
    toggleSnackbarSpy = jest.fn()
    axiosMock = {
      post: jest.fn().mockResolvedValue({
        data: {
          id: 1,
          name: 'marlon',
          fullname: 'Marlon',
          avatar_dirname: 'https://api.onion.ar/storage/images/new-avatar.jpg',
          cover_dirname: 'https://api.onion.ar/storage/images/new-cover.jpg',
        },
      }),
      $put: jest.fn().mockResolvedValue({
        id: 1,
        name: 'marlon',
        fullname: 'Marlon Updated',
      }),
    }

    global.URL.createObjectURL = jest.fn(() => 'blob:mock-preview-url')
    global.URL.revokeObjectURL = jest.fn()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  function mountForm(commerceOverride = {}) {
    const store = new Store({
      state: {
        commerce: {
          id: 1,
          name: 'marlon',
          fullname: 'Marlon',
          avatar_dirname: 'https://api.onion.ar/storage/images/old.jpg',
          cover_dirname: 'https://api.onion.ar/storage/images/old-cover.jpg',
          ...commerceOverride,
        },
      },
      actions: {
        saveCommerce: saveCommerceSpy,
        toggleSnackbar: toggleSnackbarSpy,
      },
    })

    return mount(CommerceForm, {
      localVue,
      vuetify,
      store,
      mocks: {
        $axios: axiosMock,
        $t: (key) => key,
      },
    })
  }

  test('save button is enabled when uploading an avatar for a short commerce name', async () => {
    const wrapper = mountForm({ name: 'ugo', fullname: 'Ugo' })
    await wrapper.vm.$nextTick()

    const file = new File(['img-bytes'], 'avatar.jpg', { type: 'image/jpeg' })
    wrapper.vm.changeAvatar({ target: { files: [file] } })
    await wrapper.vm.$nextTick()

    const saveBtn = wrapper.find('button[type="submit"]')
    expect(saveBtn.attributes('disabled')).toBeUndefined()
  })

  test('save button stays enabled when an image is selected even if fullname was initially blank', async () => {
    const wrapper = mountForm({ fullname: '' })
    await wrapper.vm.$nextTick()

    const file = new File(['img-bytes'], 'cover.jpg', { type: 'image/jpeg' })
    wrapper.vm.changeCover({ target: { files: [file] } })
    await wrapper.vm.$nextTick()

    const saveBtn = wrapper.find('button[type="submit"]')
    expect(saveBtn.attributes('disabled')).toBeUndefined()
  })

  test('uploading only an avatar posts FormData to /upload and skips redundant PUT', async () => {
    const wrapper = mountForm({ id: 1, fullname: 'Marlon' })
    await wrapper.vm.$nextTick()

    const file = new File(['img-bytes'], 'avatar.jpg', { type: 'image/jpeg' })
    wrapper.vm.changeAvatar({ target: { files: [file] } })
    await wrapper.vm.$nextTick()

    await wrapper.vm.submit()

    expect(axiosMock.post).toHaveBeenCalledTimes(1)
    expect(axiosMock.post).toHaveBeenCalledWith(
      'api/auth/commerces/1/upload',
      expect.any(FormData)
    )
    expect(axiosMock.$put).not.toHaveBeenCalled()
    expect(saveCommerceSpy).toHaveBeenCalled()
    expect(wrapper.vm.selectedFileAvatar).toBeNull()
  })

  test('uploading a cover while renaming calls both /upload and PUT', async () => {
    const wrapper = mountForm({ id: 1, fullname: 'Marlon' })
    await wrapper.vm.$nextTick()

    const file = new File(['img-bytes'], 'cover.jpg', { type: 'image/jpeg' })
    wrapper.vm.changeCover({ target: { files: [file] } })
    wrapper.setData({ fullname: 'Marlon Updated' })
    await wrapper.vm.$nextTick()

    await wrapper.vm.submit()

    expect(axiosMock.post).toHaveBeenCalledTimes(1)
    expect(axiosMock.$put).toHaveBeenCalledWith(
      'api/auth/commerces/1',
      expect.objectContaining({ fullname: 'Marlon Updated' })
    )
  })

  test('canceling the file picker does not throw', () => {
    const wrapper = mountForm()

    expect(() => {
      wrapper.vm.changeAvatar({ target: { files: [] } })
      wrapper.vm.changeCover({ target: { files: [] } })
    }).not.toThrow()
  })
})
