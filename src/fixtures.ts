import type { Row } from "./model";
const requesterEmail = "lee@harbor.example.test";
const service = (
  i: number,
  category = "support",
  priority = "normal",
  requiredDetailsPresent = true,
  email = requesterEmail,
) => ({
  eventId: "S" + i,
  requesterEmail: email,
  receivedAt: "2026-12-18T10:00:00Z",
  category,
  priority,
  requiredDetailsPresent,
});
const onboard = (
  i: number,
  dueDate: string,
  milestoneStatus = "pending",
  owner = "Robin",
  customerEmail = requesterEmail,
) => ({
  eventId: "O" + i,
  owner,
  customerEmail,
  dueDate: "2026-12-" + dueDate,
  scenarioDate: "2026-12-18",
  milestoneStatus,
});
const purchase = (
  i: number,
  amountUSD: number | string,
  requestedCategory = "standard",
  supportingDocumentPresent = true,
  email = requesterEmail,
) => ({
  eventId: "P" + i,
  amountUSD,
  requestedCategory,
  supportingDocumentPresent,
  requesterEmail: email,
});
export const fixtures: Row[][] = [
  [
    service(1),
    service(2, "billing", "urgent"),
    service(3, "other"),
    service(4, "support", "urgent", false),
    service(5, "billing", "urgent", true, "bad"),
    service(6, "unknown"),
    service(7, "billing"),
    service(8, "other", "urgent"),
    service(9, "support", "normal", false, ""),
    service(10, "support", "urgent"),
    service(1),
  ],
  [
    onboard(1, "17"),
    onboard(2, "18"),
    onboard(3, "19"),
    onboard(4, "17", "complete"),
    onboard(5, "19", "blocked"),
    onboard(6, "17", "pending", ""),
    onboard(7, "17", "pending", "Robin", ""),
  ],
  [
    purchase(1, 0),
    purchase(2, 4999.99),
    purchase(3, 5000),
    purchase(4, 5000.01),
    purchase(5, 8000, "restricted"),
    purchase(6, 6000, "standard", false),
    purchase(7, "oops"),
    purchase(8, 20, "standard", false, "bad"),
  ],
];
export const failureCase = service(11, "support", "urgent");
