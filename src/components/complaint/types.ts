export interface WhyDTO {
  id: string;
  order: number;
  text: string;
}

export interface ActionDTO {
  id: string;
  type: string;
  description: string;
  owner: string;
  status: string;
  dueDate: string;
}

export interface AuditDTO {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export interface ComplaintDTO {
  id: string;
  ref: string;
  customer: string;
  product: string;
  description: string;
  severity: string;
  status: string;
  fishbone: string | null;
  rootCause: string | null;
  responseLetter: string | null;
  createdAt: string;
  slaDueAt: string;
  closedAt: string | null;
  whys: WhyDTO[];
  actions: ActionDTO[];
  audit: AuditDTO[];
}
