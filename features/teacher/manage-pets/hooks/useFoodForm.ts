"use client";

import { FormEvent, useState } from "react";
import {
  DEFAULT_FOOD_DESCRIPTION,
  DEFAULT_FOOD_FORM_VALUES,
} from "@/constants";
import { FOOD_COLOR_THEME_META } from "../constants/petUiMeta";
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
 * Custom Hook quản lý state, validate và submit form Thực phẩm
 */
export function useFoodForm({ initialData, onSubmit }: UseFoodFormParams) {
  const isEditing = Boolean(initialData);

  const [name, setName] = useState(initialData?.name ?? "");
  const [filename, setFilename] = useState(
    initialData?.filename ?? DEFAULT_FOOD_FORM_VALUES.filename
  );
  const [description, setDescription] = useState(
    initialData?.description ?? ""
  );
  const [size, setSize] = useState<FoodSize>(
    initialData?.size ?? DEFAULT_FOOD_FORM_VALUES.size
  );
  const [colorTheme, setColorTheme] = useState<FoodColorTheme>(
    initialData?.colorTheme ?? DEFAULT_FOOD_FORM_VALUES.colorTheme
  );
  const [priceCoins, setPriceCoins] = useState(
    initialData?.priceCoins ?? DEFAULT_FOOD_FORM_VALUES.priceCoins
  );
  const [expGain, setExpGain] = useState(
    initialData?.expGain ?? DEFAULT_FOOD_FORM_VALUES.expGain
  );
  const [isActive, setIsActive] = useState(
    initialData?.isActive ?? DEFAULT_FOOD_FORM_VALUES.isActive
  );
  const [formError, setFormError] = useState<string | null>(null);

  const themeMeta =
    FOOD_COLOR_THEME_META[colorTheme] ?? FOOD_COLOR_THEME_META.amber;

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
        expGain,
        priceCoins,
        description: description.trim() || DEFAULT_FOOD_DESCRIPTION,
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
