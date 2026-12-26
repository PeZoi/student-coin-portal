-- Bổ sung cột location và device_type cho bảng audit_logs (không động chạm trigger immutable)
ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS location character varying(255),
  ADD COLUMN IF NOT EXISTS device_type character varying(32);

COMMENT ON COLUMN public.audit_logs.location IS 'Vị trí địa lý suy ra từ header mạng (VD: Ho Chi Minh City, VN / Localhost)';
COMMENT ON COLUMN public.audit_logs.device_type IS 'Loại thiết bị suy ra từ user-agent (desktop / tablet / mobile)';
