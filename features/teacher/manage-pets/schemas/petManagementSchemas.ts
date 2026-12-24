import { z } from "zod";
import { FoodColorThemeEnum, FoodSizeEnum, PetElementEnum } from "@/constants";

const petElementValues = [
  PetElementEnum.GRASS,
  PetElementEnum.FIRE,
  PetElementEnum.WATER,
  PetElementEnum.ELECTRIC,
  PetElementEnum.NORMAL,
  PetElementEnum.FIGHTING,
] as const;

const foodSizeValues = [
  FoodSizeEnum.SMALL,
  FoodSizeEnum.MEDIUM,
  FoodSizeEnum.LARGE,
  FoodSizeEnum.SPECIAL,
] as const;

const foodColorThemeValues = [
  FoodColorThemeEnum.SKY,
  FoodColorThemeEnum.AMBER,
  FoodColorThemeEnum.EMERALD,
  FoodColorThemeEnum.PURPLE,
  FoodColorThemeEnum.ROSE,
] as const;

const evolutionStageSchema = z.object({
  spriteId: z.number().int().min(1, "Sprite ID phải là số nguyên dương."),
  spriteTier: z.number().int().min(0).max(5).optional(),
  name: z.string().trim().min(1, "Tên dạng tiến hóa không được để trống."),
  stage: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

export const createOrUpdatePetSchema = z
  .object({
    name: z.string().trim().min(1, "Vui lòng nhập tên thú cưng.").max(80),
    element: z.enum(petElementValues).default(PetElementEnum.WATER),
    priceCoins: z
      .number()
      .int()
      .min(0, "Giá mở bán xu không được âm.")
      .max(1_000_000),
    evolutionStages: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    evolutions: z.array(evolutionStageSchema).min(1).max(3),
    isActive: z.boolean().default(true),
  })
  .refine((data) => data.evolutions.length >= data.evolutionStages, {
    message: "Số lượng bậc tiến hóa phải khớp với hệ cấp độ đã chọn.",
  });

export const patchPetSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    element: z.enum(petElementValues).optional(),
    priceCoins: z.number().int().min(0).max(1_000_000).optional(),
    evolutionStages: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    evolutions: z.array(evolutionStageSchema).min(1).max(3).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.evolutionStages === undefined ||
      (Array.isArray(data.evolutions) &&
        data.evolutions.length >= data.evolutionStages),
    {
      message:
        "Khi thay đổi số bậc tiến hóa, vui lòng cung cấp đầy đủ danh sách các bậc tiến hóa tương ứng.",
    }
  );

export const createOrUpdateFoodSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên thực phẩm.").max(80),
  filename: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên file ảnh sprite.")
    .max(120),
  size: z.enum(foodSizeValues),
  expGain: z
    .number()
    .int()
    .min(1, "Điểm kinh nghiệm (+EXP) phải lớn hơn 0.")
    .max(1_000_000),
  priceCoins: z
    .number()
    .int()
    .min(0, "Giá bán xu không được âm.")
    .max(1_000_000),
  description: z.string().trim().max(300).default(""),
  colorTheme: z.enum(foodColorThemeValues).default(FoodColorThemeEnum.AMBER),
  isActive: z.boolean().default(true),
});

export const patchFoodSchema = createOrUpdateFoodSchema.partial();

const levelStageInputSchema = z.object({
  level: z.number().int().min(1).max(3),
  requiredExp: z.number().int().min(0).max(10_000_000),
  requiredCoins: z.number().int().min(0).max(10_000_000).default(0),
});

export const updateLevelConfigSchema = z
  .object({
    twoLevel: z.object({
      stages: z.array(levelStageInputSchema).length(2),
    }),
    threeLevel: z.object({
      stages: z.array(levelStageInputSchema).length(3),
    }),
    petSetting: z.object({
      coin_to_exp_ratio: z
        .number()
        .min(0, "Tỷ lệ quy đổi Xu → EXP không được âm.")
        .max(10, "Tỷ lệ quy đổi tối đa là 10 EXP / 1 xu."),
      enable_starter_pet_gacha: z.boolean(),
    }),
  })
  .refine(
    (val) =>
      val.twoLevel.stages[0]?.level === 1 &&
      val.twoLevel.stages[1]?.level === 2,
    { message: "Thứ tự cấp độ của hệ 2 Level phải là Cấp 1 và Cấp 2." }
  )
  .refine(
    (val) =>
      val.threeLevel.stages[0]?.level === 1 &&
      val.threeLevel.stages[1]?.level === 2 &&
      val.threeLevel.stages[2]?.level === 3,
    { message: "Thứ tự cấp độ của hệ 3 Level phải là Cấp 1, Cấp 2 và Cấp 3." }
  )
  .refine((val) => (val.twoLevel.stages[1]?.requiredExp ?? 0) > 0, {
    message: "Mốc EXP lên Cấp 2 của hệ 2 Level phải lớn hơn 0.",
  })
  .refine((val) => (val.threeLevel.stages[1]?.requiredExp ?? 0) > 0, {
    message: "Mốc EXP lên Cấp 2 của hệ 3 Level phải lớn hơn 0.",
  })
  .refine(
    (val) =>
      (val.threeLevel.stages[2]?.requiredExp ?? 0) >
      (val.threeLevel.stages[1]?.requiredExp ?? 0),
    {
      message: "Mốc EXP lên Cấp 3 phải lớn hơn mốc EXP của Cấp 2.",
    }
  );
