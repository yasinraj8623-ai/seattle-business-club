"use client";

import ConfirmDelete from "@/components/admin/ConfirmDelete";
import { deleteMember } from "../actions";

export default function DeleteMemberButton({ id, name }: { id: string; name: string }) {
  return <ConfirmDelete title={`Delete member "${name}"?`} action={() => deleteMember(id)} />;
}
