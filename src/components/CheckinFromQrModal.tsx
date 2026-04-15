import { useEffect, useRef, useState } from 'react';
import { Modal, Input, Button, Space, Typography, message } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import jsQR from 'jsqr';
import { useIsMobile } from '../hooks/useIsMobile';
import { daycareOrderApi } from '../services/adminApi';

type Props = {
  open: boolean;
  onClose: () => void;
};

interface BarcodeDetectorClass {
  new (options?: { formats?: string[] }): {
    detect(image: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
  };
}

/** 缩小采样减轻 jsQR CPU 压力 */
const MAX_JSQR_SCAN_EDGE = 960;

function decodeQrWithJsQr(video: HTMLVideoElement): string | null {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) return null;
  let cw = w;
  let ch = h;
  if (w > MAX_JSQR_SCAN_EDGE) {
    cw = MAX_JSQR_SCAN_EDGE;
    ch = Math.round((h * MAX_JSQR_SCAN_EDGE) / w);
  }
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, cw, ch);
  const imageData = ctx.getImageData(0, 0, cw, ch);
  const result = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  });
  return result?.data ?? null;
}

async function decodeVideoFrame(video: HTMLVideoElement): Promise<string | null> {
  const BD = (window as unknown as { BarcodeDetector?: BarcodeDetectorClass }).BarcodeDetector;
  if (BD) {
    try {
      const detector = new BD({ formats: ['qr_code'] });
      const bitmap = await createImageBitmap(video);
      const codes = await detector.detect(bitmap);
      bitmap.close();
      const raw = codes[0]?.rawValue;
      if (raw) return raw;
    } catch {
      /* 原生失败时继续走 jsQR */
    }
  }
  return decodeQrWithJsQr(video);
}

export function CheckinFromQrModal({ open, onClose }: Props) {
  const [qrPayload, setQrPayload] = useState('');
  const qrPayloadRef = useRef('');
  useEffect(() => {
    qrPayloadRef.current = qrPayload;
  }, [qrPayload]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload: string) =>
      daycareOrderApi.checkinFromQr({ qr_payload: payload.trim() }),
    onSuccess: (res) => {
      message.success(
        res.dog_name ? `入园打卡成功：${res.dog_name}` : '入园打卡成功'
      );
      queryClient.invalidateQueries({ queryKey: ['daycare-order'] });
      setQrPayload('');
      onClose();
    },
    onError: (e: Error) => message.error(e.message || '打卡失败'),
  });

  const stopCamera = () => {
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOn(false);
  };

  /** `<video>` 仅在 cameraOn 为 true 时才挂载，须在挂载后再绑定 MediaStream，否则 ref 一直为 null，画面全黑 */
  useEffect(() => {
    if (!cameraOn || !streamRef.current) return;
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = streamRef.current;
    void video.play().catch(() => {
      /* 忽略：部分浏览器在策略限制下需用户手势，此处已随按钮点击触发 */
    });
  }, [cameraOn]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
    } catch {
      message.error('无法打开摄像头，请检查权限或手动粘贴二维码内容');
    }
  };

  /** 打开摄像头后定时自动识别，无需点击按钮 */
  const autoScanToastForRef = useRef<string | null>(null);
  useEffect(() => {
    if (!cameraOn) {
      autoScanToastForRef.current = null;
      return;
    }

    let cancelled = false;
    let busy = false;
    const SCAN_MS = 280;

    const tick = async () => {
      if (cancelled || busy) return;
      const video = videoRef.current;
      if (!video?.videoWidth) return;

      busy = true;
      try {
        const raw = await decodeVideoFrame(video);
        if (cancelled || !raw) return;
        if (qrPayloadRef.current === raw) return;
        setQrPayload(raw);
        if (autoScanToastForRef.current !== raw) {
          autoScanToastForRef.current = raw;
          message.success('已识别二维码');
        }
      } catch {
        /* 单帧失败忽略，下一帧继续 */
      } finally {
        busy = false;
      }
    };

    const id = window.setInterval(() => {
      void tick();
    }, SCAN_MS);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [cameraOn]);

  const handleOk = () => {
    if (!qrPayload.trim()) {
      message.warning('请填写或识别二维码内容');
      return;
    }
    mutation.mutate(qrPayload);
  };

  return (
    <Modal
      title="入园打卡（扫描用户出示的入园二维码）"
      open={open}
      onCancel={() => {
        stopCamera();
        onClose();
      }}
      width={isMobile ? '100%' : 520}
      styles={isMobile ? { body: { paddingTop: 12 } } : undefined}
      footer={
        <Space>
          <Button onClick={() => { stopCamera(); onClose(); }}>取消</Button>
          <Button type="primary" loading={mutation.isPending} onClick={handleOk}>
            确认打卡
          </Button>
        </Space>
      }
      destroyOnClose
      afterClose={() => {
        stopCamera();
        setQrPayload('');
      }}
    >
      <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
        请让用户出示小程序打卡页的入园二维码。打开摄像头后会自动识别画面中的二维码，也可将内容粘贴到下方。
      </Typography.Paragraph>
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <div>
          <Space wrap>
            {!cameraOn ? (
              <Button onClick={startCamera}>打开摄像头</Button>
            ) : (
              <Button danger type="link" onClick={stopCamera}>
                关闭摄像头
              </Button>
            )}
          </Space>
        </div>
        {cameraOn ? (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            style={{ width: '100%', maxHeight: 280, borderRadius: 8, background: '#000' }}
          />
        ) : null}
        <Input.TextArea
          rows={4}
          value={qrPayload}
          onChange={(e) => setQrPayload(e.target.value)}
          placeholder="二维码内容（qr_payload），摄像头识别后自动填入"
        />
      </Space>
    </Modal>
  );
}
