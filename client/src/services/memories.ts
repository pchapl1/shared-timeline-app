import { api } from './api';

import type {
  CreateMemoryData,
  Memory,
  MemoryComment,
} from '../types/memory';

type ReactNativeFile = {
  uri: string;
  name: string;
  type: string;
};

export type UpdateMemoryPayload = {
  trip?: number | null;
  title?: string;
  description?: string;
  memory_date?: string;
  location_name?: string;
  latitude?: string | null;
  longitude?: string | null;
};

type PaginatedMemoriesResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Memory[];
};

function getFileInfo(uri: string, index: number) {
  let filename =
    uri.split('/').pop() || `photo-${index + 1}.jpg`;

  if (!filename.includes('.')) {
    filename = `${filename}.jpg`;
  }

  const extension =
    filename.split('.').pop()?.toLowerCase() ?? 'jpg';

  const type =
    extension === 'png'
      ? 'image/png'
      : extension === 'webp'
        ? 'image/webp'
        : 'image/jpeg';

  return {
    filename,
    type,
  };
}

function createReactNativeFile(
  uri: string,
  filename: string,
  type: string
): ReactNativeFile {
  return {
    uri,
    name: filename,
    type,
  };
}

export async function createMemory(data: CreateMemoryData) {
  const formData = new FormData();

  formData.append('circle', String(data.circleId));

  if (data.trip) {
    formData.append('trip', String(data.trip));
  }

  formData.append('title', data.title);
  formData.append('description', data.description);
  formData.append('memory_date', data.memoryDate);

  const imageUris = data.imageUris?.length
    ? data.imageUris
    : data.imageUri
      ? [data.imageUri]
      : [];

  for (let i = 0; i < imageUris.length; i++) {
    const uri = imageUris[i];

    const { filename, type } = getFileInfo(uri, i);

    formData.append(
      'photos',
      createReactNativeFile(uri, filename, type) as any
    );
  }

  if (imageUris.length > 0) {
    const firstImageUri = imageUris[0];

    const { filename, type } = getFileInfo(
      firstImageUri,
      0
    );

    formData.append(
      'photo',
      createReactNativeFile(
        firstImageUri,
        filename,
        type
      ) as any
    );
  }

  if (data.locationName) {
    formData.append('location_name', data.locationName);
  }

  if (data.latitude) {
    formData.append('latitude', data.latitude);
  }

  if (data.longitude) {
    formData.append('longitude', data.longitude);
  }

  if (data.quiet) {
    formData.append('quiet', 'true');
  }

  return api.post<Memory>('/memories/', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}

// More photos for a memory you posted, a batch at a time (big days from a
// past trip).
export async function addMemoryPhotos(memoryId: number, imageUris: string[]) {
  const formData = new FormData();
  imageUris.forEach((uri, i) => {
    const { filename, type } = getFileInfo(uri, i);
    formData.append('photos', createReactNativeFile(uri, filename, type) as any);
  });
  const response = await api.post<Memory>(`/memories/${memoryId}/photos/`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function getMemories() {
  const response = await api.get<Memory[] | PaginatedMemoriesResponse>(
    '/memories/'
  );

  return response.data;
}

export async function getCircleMemories(
  circleId: number,
  page = 1
) {
  const response = await api.get<PaginatedMemoriesResponse>(
    `/memories/?circle=${circleId}&page=${page}`
  );

  return response.data;
}

export async function updateMemory(
  memoryId: number,
  payload: UpdateMemoryPayload
) {
  const response = await api.patch<Memory>(
    `/memories/${memoryId}/`,
    payload
  );

  return response.data;
}

export async function deleteMemory(memoryId: number) {
  await api.delete(`/memories/${memoryId}/`);
}

export async function toggleMemoryReaction(memoryId: number) {
  const response = await api.post(
    `/memories/${memoryId}/toggle_reaction/`
  );

  return response.data;
}

export async function getMemoryComments(memoryId: number) {
  return api.get<MemoryComment[]>(
    `/memories/${memoryId}/comments/`
  );
}

export async function createMemoryComment(
  memoryId: number,
  content: string
) {
  return api.post<MemoryComment>(
    `/memories/${memoryId}/comments/`,
    { content }
  );
}

export async function deleteMemoryComment(
  memoryId: number,
  commentId: number
) {
  return api.delete(
    `/memories/${memoryId}/comments/${commentId}/`
  );
}