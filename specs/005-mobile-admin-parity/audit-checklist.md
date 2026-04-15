# Mobile parity audit checklist

| moduleId | list status | detail status | notes |
|----------|-------------|---------------|-------|
| daycare-order | pass | pass | 参照实现；DescriptionBlock 响应式 |
| training-order | pass | pass | renderMobileCard + ResponsiveDateRangePicker；详情 DescriptionBlock |
| membership-order | pass | pass | ResponsiveDateRangePicker；EditExpiryDrawer 已有移动宽度 |
| pickup-calendar | pass | pass | 列表已有卡片；Drawer/Modal 已有 useIsMobile |
| sku | pass | pass | renderMobileCard；EditSkuDrawer 已有移动宽度；详情定价区横向滚动可接受 |
| spu | pass | pass | renderMobileCard；EditSpuDrawer 已有移动宽度 |
| dog-memberships | pass | pass | renderMobileCard |
| campus | pass | pass | 列表已有日历卡片；园区详情 DescriptionBlock；EditCampusDrawer / CampusCalendarDayModal 已有移动宽度 |
| coupon | pass | pass | renderMobileCard；EditCouponDrawer 内 Modal 已补 width 90% |
| admins | pass | — | MobileCardList + Modal 90% |
| users | pass | pass | renderMobileCard；EditUserDrawer 已有移动宽度 |

**T033 手工验证**：按 `quickstart.md` 在浏览器 375px 下抽检日托订单对照；全站日历月份依赖 `src/main.tsx` 的 `dayjs.locale('zh-cn')`。

_Status values_: `pass` | `gap` | `exception`
