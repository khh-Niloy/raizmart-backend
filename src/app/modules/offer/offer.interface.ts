export interface IOffer {
  _id?: string;
  imageUrl: string;
  urlLink?: string;
  endAt?: Date;
  status: "active" | "inactive";
}


