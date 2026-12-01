"use client";

import { FormEvent, useState } from "react";
import { FOOD_COLOR_THEME_META, FOOD_SIZE_META } from "../constants/petUiMeta";
import {
  FoodColorTheme,
  FoodSize,
  ManagedFoodFormInput,
  ManagedFoodItem,
} from "../types";

interface UseFoodFormParams {
  initialData: ManagedFoodItem | null;
  onSubmit: (data: ManagedFoodFormInput, editingId?: string) => void;
}

/**
 * Custom Hook quản lý state, validate và submit form Thực phẩm (Admin)
 */
export function useFoodForm({ initialData, onSubmit }: UseFoodFormParams) {
  const isEditing = Boolean(initialData);

  const [name, setName] = useState(initialData?.name ?? "");
  const [filename, setFilename] = useState(
    initialData?.filename ?? "oran-berry.png"
  );
  const [description, setDescription] = useState(
    initialData?.description ?? ""
  );
  const [size, setSize] = useState<FoodSize>(initialData?.size ?? "small");
  const [colorTheme, setColorTheme] = useState<FoodColorTheme>(
    initialData?.colorTheme ?? "amber"
  );
  const [priceCoins, setPriceCoins] = useState(initialData?.priceCoins ?? 40);
  const [expGain, setExpGain] = useState(initialData?.expGain ?? 60);
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);
  const [formError, setFormError] = useState<string | null>(null);

  const themeMeta = FOOD_COLOR_THEME_META[colorTheme];
  const sizeMeta = FOOD_SIZE_META[size];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError("Vui lòng nhập tên thực phẩm.");
      return;
    }
    if (!filename.trim()) {
      setFormError("Vui lòng chọn hoặc nhập tên file ảnh sprite.");
      return;
    }
    if (expGain <= 0) {
      setFormError("Điểm kinh nghiệm (+EXP) phải lớn hơn 0.");
      return;
    }

    setFormError(null);
    onSubmit(
      {
        name: name.trim(),
        filename: filename.trim(),
        size,
        sizeLabel: sizeMeta.label,
        expGain,
        priceCoins,
        description:
          description.trim() ||
          "Thực phẩm bổ dưỡng giúp thú cưng mau lớn và nhanh tiến hóa.",
        colorTheme,
        isActive,
      },
      initialData?.id
    );
  };

  return {
    isEditing,
    name,
    setName,
    filename,
    setFilename,
    description,
    setDescription,
    size,
    setSize,
    colorTheme,
    setColorTheme,
    priceCoins,
    setPriceCoins,
    expGain,
    setExpGain,
    isActive,
    setIsActive,
    formError,
    setFormError,
    themeMeta,
    handleSubmit,
  };
}
