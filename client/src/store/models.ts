import type { AdminModel, ModelInput, PublicModel } from '@echo/shared';
import { create } from 'zustand';
import { modelApi } from '../lib/api';

interface ModelsState {
  models: PublicModel[];
  adminModels: AdminModel[];
  selectedModelId: number | null;
  loading: boolean;
  loadModels: () => Promise<void>;
  loadAdminModels: () => Promise<void>;
  selectModel: (id: number | null) => void;
  createModel: (body: ModelInput) => Promise<void>;
  updateModel: (id: number, body: Partial<ModelInput>) => Promise<void>;
  removeModel: (id: number) => Promise<void>;
}

export const useModelsStore = create<ModelsState>((set, get) => ({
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
