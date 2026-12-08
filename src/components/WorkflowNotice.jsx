import { Alert } from "antd";
import { useLocation } from "react-router-dom";
import { WORKFLOW } from "../services/workflow";

export default function WorkflowNotice() {
  const { pathname } = useLocation();
  const step = WORKFLOW.find(item => item.path === pathname);
  if (!step) return null;
  return <Alert style={{ marginBottom: 18 }} showIcon type="info" title={`${step.title} · ${step.actor}`} description={<><strong>Đầu vào:</strong> {step.input} <strong>Xử lý:</strong> {step.process} <strong>Đầu ra:</strong> {step.output}.</>} />;
}
