import { create } from 'zustand';
import { modelApi } from '../lib/api';
export const useModelsStore = create((set, get) => ({
    models: [],
    adminModels: [],
    selectedModelId: null,
    loading: false,
    async loadModels() {
        set({ loading: true });
        const { models } = await modelApi.list();
        set((state) => ({
            models,
            selectedModelId: state.selectedModelId ?? models[0]?.id ?? null,
            loading: false,
        }));
    },
    async loadAdminModels() {
        set({ loading: true });
        const { models } = await modelApi.adminList();
        set({ adminModels: models, loading: false });
    },
    selectModel(id) {
        set({ selectedModelId: id });
    },
    async createModel(body) {
        await modelApi.create(body);
        await get().loadAdminModels();
        await get().loadModels();
    },
    async updateModel(id, body) {
        await modelApi.update(id, body);
        await get().loadAdminModels();
        await get().loadModels();
    },
    async removeModel(id) {
        await modelApi.remove(id);
        set((state) => ({ selectedModelId: state.selectedModelId === id ? null : state.selectedModelId }));
        await get().loadAdminModels();
        await get().loadModels();
    },
}));
