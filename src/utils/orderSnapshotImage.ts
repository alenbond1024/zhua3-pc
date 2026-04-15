/**
 * 后台订单 / 预约接口中，云对象会将 cloud:// 转为带域名的 HTTPS，并写入 *_display 字段。
 * 展示时优先使用 display，再回退到存库的 fileID / 原 URL。
 */

export function orderSnapshotPetImageUrl(snapshot: Record<string, unknown> | undefined | null): string {
  if (!snapshot) return '';
  const dogInfo = snapshot.dog_info as Record<string, unknown> | undefined;
  const fromDog =
    (dogInfo?.main_image_display as string | undefined) ||
    (dogInfo?.main_image as string | undefined);
  const fromSnap =
    (snapshot.icon_display as string | undefined) || (snapshot.icon as string | undefined);
  return String(fromDog || fromSnap || '').trim();
}

export function dogSnapshotImageUrl(dog: Record<string, unknown> | undefined | null): string {
  if (!dog) return '';
  return String(
    (dog.main_image_display as string | undefined) ||
      (dog.main_image as string | undefined) ||
      ''
  ).trim();
}

/** 训犬/会员列表：dog_info + icon 与 orderSnapshotPetImageUrl 一致 */
export function orderSnapshotTrainingOrMembershipIcon(snapshot: Record<string, unknown> | undefined | null): string {
  return orderSnapshotPetImageUrl(snapshot);
}
