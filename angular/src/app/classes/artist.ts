export interface Artist {
  _id: string;
  name: string;
  image: string;
  spotifyId?: string;
  genre?: string[];
  followers: string[];
  followerCount: number;
  featured: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
