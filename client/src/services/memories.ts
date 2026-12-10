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

// Photos go straight from the phone to photo storage (Cloudflare R2) with
// signed links, not through the small server, which ran out of memory on a
// day of full-size photos (Dec 10). Returns null when the server has no
// photo storage (local runs), so callers fall back to a normal upload.
export async function uploadPhotosDirect(
  uris: string[],
  onProgress?: (done: number) => void,
): Promise<string[] | null> {
  if (!uris.length) return [];
  const keys: string[] = [];
  for (let start = 0; start < uris.length; start += 50) {
    const chunk = uris.slice(start, start + 50);
    const { data } = await api.post<{ direct: boolean; uploads?: { key: string; url: string; content_type: string }[] }>(
      '/uploads/presign/',
      { count: chunk.length, content_type: 'image/jpeg' },
    );
    if (!data.direct || !data.uploads) return null;
    const slots = data.uploads;
    let next = 0;
    // Three at a time keeps a phone connection busy without choking it.
    const worker = async () => {
      while (next < chunk.length) {
        const i = next++;
        const file = await (await fetch(chunk[i])).blob();
        let tries = 0;
        for (;;) {
          const res = await fetch(slots[i].url, {
            method: 'PUT',
            headers: { 'Content-Type': slots[i].content_type },
            body: file,
          }).catch(() => null);
          if (res && res.ok) break;
          if (++tries >= 3) throw new Error('Photo upload failed');
          await new Promise((r) => setTimeout(r, 1500 * tries));
        }
        keys[start + i] = slots[i].key;
        onProgress?.(keys.filter(Boolean).length);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }
  return keys;
}

export async function createMemory(data: CreateMemoryData) {
  const uris = data.imageUris?.length ? data.imageUris : data.imageUri ? [data.imageUri] : [];
  const keys = data.photoKeys ?? (uris.length ? await uploadPhotosDirect(uris) : []);
  if (keys) {
    return api.post<Memory>('/memories/', {
      circle: data.circleId,
      trip: data.trip || null,
      title: data.title,
      description: data.description,
      memory_date: data.memoryDate,
      location_name: data.locationName || '',
      latitude: data.latitude || null,
      longitude: data.longitude || null,
      photo_keys: keys,
      quiet: data.quiet ? 'true' : '',
    });
  }
  return createMemoryMultipart(data);
}

async function createMemoryMultipart(data: CreateMemoryData) {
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
export async function addMemoryPhotos(memoryId: number, imageUris: string[], photoKeys?: string[]) {
  const keys = photoKeys ?? (await uploadPhotosDirect(imageUris));
  if (keys) {
    const response = await api.post<Memory>(`/memories/${memoryId}/photos/`, { photo_keys: keys });
    return response.data;
  }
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