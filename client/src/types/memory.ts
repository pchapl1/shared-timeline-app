export type MemoryPhoto = {
  id: number;
  image: string;
  created_at: string;
};

export type MemoryCreator = {
  id: number;
  username: string;
};

export type Memory = {
  id: number;
  circle: number;
  trip?: number | null;
  title: string;
  description: string;
  memory_date: string;
  location_name?: string;
  latitude?: string;
  longitude?: string;
  photo?: string | null;
  photos?: MemoryPhoto[];
  reaction_count?: number;
  has_reacted?: boolean;
  comments?: MemoryComment[];
  comment_count?: number;
  circle_name?: string;
  trip_title?: string | null;
  created_by?: MemoryCreator | null;
  created_at?: string;
  updated_at?: string;
};

export type MemoryComment = {
  id: number;
  memory: number;
  user: {
    id: number;
    username: string;
  };
  content: string;
  created_at: string;
  updated_at: string;
};

export type CreateMemoryData = {
  circleId: string;
  trip?: number | null;
  title: string;
  description: string;
  memoryDate: string;
  locationName?: string;
  latitude?: string;
  longitude?: string;
  imageUri?: string | null;
  imageUris?: string[];
  // A past trip import posts several memories; only the first notifies.
  quiet?: boolean;
  // Photos already in storage (direct uploads); skips uploading imageUris.
  photoKeys?: string[];
};

