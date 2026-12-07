import type { HelpTours } from "../topics";

// Guided tour texts (en). Each step points at one area of the screen.
const en: HelpTours = {
  start: {
    sidebar: {
      title: "The sidebar",
      text: "All sections live here. Which ones you see depends on your role. Collapse or expand it with the [ key.",
    },
    search: {
      title: "Find anything",
      text: "Find a patient by name, MRN, FIN or phone, jump to a page or run a command. Shortcut: Ctrl K.",
    },
    help: {
      title: "Help is always here",
      text: "If you forget how a section works, press here or F1. The help for the page you are on opens.",
    },
    notifications: {
      title: "Notifications",
      text: "Lab results, check-ins and other news for you appear here. Urgent ones are marked.",
    },
    account: {
      title: "Your account",
      text: "Profile, password, appearance and signing out are in this menu.",
    },
  },
  appointments: {
    views: {
      title: "Choose a view",
      text: "List is for searching and filtering, Day shows all doctors side by side, Week shows one doctor's week.",
    },
    book: {
      title: "Book an appointment",
      text: "Press here to choose the patient, the doctor and a free time. Shortcut: N.",
    },
    calendar: {
      title: "The calendar",
      text: "Click an empty cell to book at that time. Drag an appointment to move it to another time.",
    },
    search: {
      title: "Search",
      text: "Find an appointment by the patient's name or MRN. The filters next to it narrow the period, department, doctor and status.",
    },
  },
  encounter: {
    allergies: {
      title: "Allergies",
      text: "The patient's allergies are always shown at the top. Check them before prescribing.",
    },
    notes: {
      title: "Visit notes",
      text: "Write the complaint, examination and plan; everything saves automatically. The visit cannot be closed without a chief complaint.",
    },
    vitals: {
      title: "Vital signs",
      text: "Blood pressure, pulse, temperature and more. Values outside the normal range are marked with color and text.",
    },
    bodyMap: {
      title: "Body map",
      text: "Mark where the pain or injury is on the model. These places are collected in the patient's history.",
    },
    diagnoses: {
      title: "Diagnoses",
      text: "Type an ICD-10 code or name and pick it. The visit cannot be closed without a primary diagnosis.",
    },
    prescriptions: {
      title: "Prescriptions",
      text: "Pick medicines from the catalog. If one matches the patient's allergies, the system warns you.",
    },
    lab: {
      title: "Lab tests",
      text: "Order tests. You get a notification when a result is ready, and it appears here.",
    },
    close: {
      title: "Closing the visit",
      text: "Close the visit when everything is done. After that it cannot change, and a draft invoice is created.",
    },
  },
  labQueue: {
    department: {
      title: "Department",
      text: "The board shows the orders of the chosen department and updates live.",
    },
    ordered: {
      title: "Waiting for a sample",
      text: "New orders land here, urgent ones on top. Press “Sample taken” on the card once you have the sample.",
    },
    collected: {
      title: "Waiting for a result",
      text: "This is where you enter the values. An abnormal result sends the doctor an urgent notification.",
    },
    done: {
      title: "Done today",
      text: "Results already sent to doctors. You can add the report later with “View”.",
    },
  },
  patients: {
    search: {
      title: "Search first",
      text: "Before registering, search by name, MRN, FIN or phone. This prevents duplicate records.",
    },
    register: {
      title: "New patient",
      text: "If the patient is not found, register them here. The MRN is assigned automatically. Shortcut: N.",
    },
  },
  patientProfile: {
    allergies: {
      title: "Allergy banner",
      text: "The patient's allergies are always visible and this banner cannot be closed.",
    },
    hero: {
      title: "Who the patient is",
      text: "Name, MRN, age, sex and contact details. The edit and booking buttons are here too.",
    },
    tabs: {
      title: "Sections",
      text: "Clinical summary, appointments, medical history, invoices and documents. Which tabs you see depends on your role.",
    },
  },
  invoices: {
    tabs: {
      title: "Statuses",
      text: "Drafts need checking, To collect holds invoices waiting for payment, and Overdue holds those past their due date.",
    },
    search: {
      title: "Search",
      text: "Find an invoice by number, patient name or MRN. Click a row to open the invoice.",
    },
  },
};

export default en;
