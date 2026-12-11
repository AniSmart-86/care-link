"use client";

import { deleteAvailabilitySlot, setAvailabilitySlots } from "@/actions/availability";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { AlertCircle, Clock, Loader2, Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { toast } from "sonner";

type AvailabilityRange = {
  startTime: string;
  endTime: string;
};

interface AvailabilitySettingProps {
  slots: {
    id: string;
    startTime: string;
    endTime: string;
  }[];
}

const AvailabilitySetting: React.FC<AvailabilitySettingProps> = ({ slots }) => {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [ranges, setRanges] = useState<AvailabilityRange[]>([]);
  const [saving, setSaving] = useState(false);
  const [deletingSlotId, setDeletingSlotId] = useState<string | null>(null);

  const formatRange = (value: string, pattern: string) => {
    try {
      return format(new Date(value), pattern);
    } catch {
      return "Invalid date";
    }
  };

  const addRange = () => {
    if (!selectedDate || !startTime || !endTime) {
      toast.error("Choose a date, start time, and end time.");
      return;
    }

    const startDate = new Date(`${selectedDate}T${startTime}:00`);
    const endDate = new Date(`${selectedDate}T${endTime}:00`);
    const duration = (endDate.getTime() - startDate.getTime()) / 60000;
    if (
      startDate <= new Date() ||
      startDate >= endDate ||
      startDate.getMinutes() % 30 !== 0 ||
      endDate.getMinutes() % 30 !== 0 ||
      duration < 30 ||
      duration % 30 !== 0
    ) {
      toast.error("Choose a future time range using 30-minute increments.");
      return;
    }

    const newRange = {
      startTime: startDate.toISOString(),
      endTime: endDate.toISOString(),
    };
    if (
      ranges.some(
        (range) =>
          startDate < new Date(range.endTime) && endDate > new Date(range.startTime)
      )
    ) {
      toast.error("Time ranges cannot overlap.");
      return;
    }

    setRanges((current) =>
      [...current, newRange].sort(
        (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
      )
    );
    setStartTime("");
    setEndTime("");
  };

  const saveRanges = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || ranges.length === 0) return;

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("slotsJson", JSON.stringify(ranges));
      const result = await setAvailabilitySlots(formData);
      if (result.success) {
        setRanges([]);
        setShowForm(false);
        toast.success("Availability saved.");
        router.refresh();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save availability.");
    } finally {
      setSaving(false);
    }
  };

  const removeSlot = async (slotId: string) => {
    if (deletingSlotId) return;
    setDeletingSlotId(slotId);
    try {
      await deleteAvailabilitySlot(slotId);
      toast.success("Availability removed.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to remove availability.");
    } finally {
      setDeletingSlotId(null);
    }
  };

  return (
    <Card className="border-emerald-900/20">
      <CardHeader className="text-center">
        <CardTitle className="text-xl font-bold text-white flex items-center justify-center">
          <Clock className="h-5 w-5 mr-2 text-emerald-400" />
          Availability Settings
        </CardTitle>
        <CardDescription>
          Set the specific dates and times you are available for appointments.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {!showForm ? (
          <>
            <div className="mb-6">
              <h3 className="text-lg font-bold text-white mb-3">
                Upcoming Availability
              </h3>
              {slots.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No upcoming availability yet. Add dated time ranges to let
                  patients book a consultation.
                </p>
              ) : (
                <div className="space-y-2">
                  {slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-md bg-muted/20 border border-emerald-900/20"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="bg-emerald-900/20 p-2 rounded-full shrink-0">
                          <Clock className="h-4 w-4 text-emerald-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-white font-medium">
                            {formatRange(slot.startTime, "EEE, MMM d, yyyy")}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {formatRange(slot.startTime, "h:mm a")} -{" "}
                            {formatRange(slot.endTime, "h:mm a")}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Remove availability"
                        onClick={() => removeSlot(slot.id)}
                        disabled={deletingSlotId !== null}
                        className="shrink-0 text-muted-foreground hover:text-red-400"
                      >
                        {deletingSlotId === slot.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Button
              onClick={() => setShowForm(true)}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Availability
            </Button>
          </>
        ) : (
          <form
            className="space-y-4 border border-emerald-900/20 rounded-md p-4"
            onSubmit={saveRanges}
          >
            <h3 className="text-lg font-bold text-white">Add dates and times</h3>
            <p className="text-xs text-muted-foreground">
              Add one or more future date ranges. Patients will see available
              30-minute appointments within each range.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="availabilityDate">Date</Label>
                <Input
                  id="availabilityDate"
                  type="date"
                  min={format(new Date(), "yyyy-MM-dd")}
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  required
                  className="bg-background border-emerald-800"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="startTime">Start time</Label>
                <Input
                  id="startTime"
                  type="time"
                  step={1800}
                  value={startTime}
                  onChange={(event) => setStartTime(event.target.value)}
                  required
                  className="bg-background border-emerald-800"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endTime">End time</Label>
                <Input
                  id="endTime"
                  type="time"
                  step={1800}
                  value={endTime}
                  onChange={(event) => setEndTime(event.target.value)}
                  required
                  className="bg-background border-emerald-800"
                />
              </div>
            </div>

            <Button
              type="button"
              onClick={addRange}
              variant="outline"
              className="w-full border-emerald-800/40 text-emerald-400"
            >
              <Plus className="h-4 w-4 mr-1" />
              Add this time range
            </Button>

            {ranges.length > 0 && (
              <ul className="space-y-2">
                {ranges.map((range) => (
                  <li
                    key={`${range.startTime}-${range.endTime}`}
                    className="flex items-center justify-between gap-3 rounded-md border border-emerald-900/30 bg-muted/20 p-3 text-sm"
                  >
                    <span className="min-w-0 text-white">
                      {formatRange(range.startTime, "EEE, MMM d, yyyy")}{" "}
                      <span className="text-muted-foreground">
                        {formatRange(range.startTime, "h:mm a")} -{" "}
                        {formatRange(range.endTime, "h:mm a")}
                      </span>
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Remove selected time range"
                      onClick={() =>
                        setRanges((current) =>
                          current.filter(
                            (item) =>
                              item.startTime !== range.startTime ||
                              item.endTime !== range.endTime
                          )
                        )
                      }
                      className="shrink-0 text-muted-foreground hover:text-red-400"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-3">
              <Button
                onClick={() => {
                  setRanges([]);
                  setShowForm(false);
                }}
                variant="outline"
                disabled={saving}
                type="button"
                className="border-emerald-900/30"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || ranges.length === 0}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Availability"
                )}
              </Button>
            </div>
          </form>
        )}

        <div className="mt-6 p-4 bg-amber-900/50 border border-amber-400 rounded-md">
          <h4 className="font-bold text-white mb-2 flex items-center">
            <AlertCircle className="h-4 w-4 mr-2 text-amber-400 font-bold" />
            How It Works
          </h4>
          <p className="text-xs text-muted-foreground">
            Each range is saved only for the date you choose. Patients can book
            30-minute slots in available ranges. Existing paid appointments
            remain protected when you update your schedule.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default AvailabilitySetting;
