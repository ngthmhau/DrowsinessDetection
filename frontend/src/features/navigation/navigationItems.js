// Sidebar and phone navigation share the same destinations and labels.
export const navigationItems = [
  { page: "Dashboard", label: "Tổng quan" },
  { page: "Live", label: "Giám sát trực tiếp" },
  { page: "History", label: "Lịch sử" },
  { page: "Reporting", label: "Báo cáo" },
  { page: "Settings", label: "Cài đặt" },
];

export const pages = navigationItems.map(({ page }) => [page]);
// Keep monitoring in the raised center slot of the original phone dock.
export const mobileTabs = ["Dashboard", "History", "Live", "Reporting", "Settings"]
  .map(page => navigationItems.find(item => item.page === page));
