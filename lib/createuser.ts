import { getCurrentUser } from "./auth";

export const createUser = async () => {
  return await getCurrentUser();
};
