export const cities = [
  "Toshkent",
  "Samarqand",
  "Buxoro",
  "Navoiy",
  "Jizzax",
  "Guliston",
  "Qarshi",
];
export const searchApostrophes = ["‘", "’", "ʻ", "ʼ"];
export function normalizeSearchApostrophes(value) {
  return searchApostrophes.reduce((text, mark) => text.replaceAll(mark, "'"), value);
}

export const statuses = {
  waiting: "Kutilmoqda",
  transit: "Yo‘lda",
  delivered: "Yetkazildi",
};
export const vehicleFields = ["model", "driver", "plate", "capacity"];
export const shipmentFields = [
  "cargo",
  "origin",
  "destination",
  "weight",
  "status",
  "vehicle_id",
];
