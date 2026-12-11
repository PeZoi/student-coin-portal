import { AppRoutes } from "@/constants/routes";
import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import {
  ChangePasswordFormValues,
  ChangePinFormValues,
} from "../schemas/authSchemas";

export const accountSecurityService = {
  async changePassword(payload: ChangePasswordFormValues): Promise<string> {
    const res = await http.post<ApiResponse<{ changed: boolean }>>(
      AppRoutes.API.AUTH.CHANGE_PASSWORD,
      payload
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể đổi mật khẩu.");
    }
    return res.message || "Đổi mật khẩu thành công!";
  },

  async changePin(payload: ChangePinFormValues): Promise<string> {
    const res = await http.post<ApiResponse<{ changed: boolean }>>(
      AppRoutes.API.AUTH.CHANGE_PIN,
      payload
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể đổi mã PIN.");
    }
    return res.message || "Đổi mã PIN thành công!";
  },
};
