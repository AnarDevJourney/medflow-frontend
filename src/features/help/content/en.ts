import type { HelpContent } from "../topics";

// Help texts (en). **Button label** = bold, [[mod+k]] = keycaps.
// Button labels must match the screen (locales/en.json).
const en: HelpContent = {
  start: {
    summary: "Menu, search and help: the basics for finding your way around quickly.",
    keywords:
      "getting started menu navigation search shortcuts theme language profile notifications",
    sections: {
      layout: {
        title: "How the screen is laid out",
        points: [
          "On the left is the **sidebar**. It shows only the sections your role can open. Collapse or expand it with [[[]].",
          "The top bar holds search, shortcuts, appearance (theme), language, notifications and your account menu.",
          "You can arrange the sidebar the way you like. It is saved to your account, so it looks the same on any computer.",
        ],
      },
      find: {
        title: "Find a patient or a page fast",
        steps: [
          "Press [[mod+k]] or click the search box at the top.",
          "Type the patient's name, MRN, FIN or phone (at least 2 characters). Page and command names are searched too.",
          "Pick a result with the arrow keys and press [[enter]].",
        ],
        note: {
          tone: "info",
          text: "You can also jump to pages from the keyboard: G, then a letter. For example, [[g p]] opens Patients and [[g a]] opens Appointments. All shortcuts are in the [[?]] window.",
        },
      },
      help: {
        title: "Using this help",
        points: [
          "[[f1]] or the question mark at the top opens this panel. It opens with the topic of the page you are on.",
          "You can keep working while the panel is open. When you go to another page, the topic follows.",
          "Type the name of a button or a task in the search box above, for example “payment”, “cancel” or “allergy”.",
        ],
      },
    },
    tips: [
      "If you close a form half-filled, what you typed is kept as a draft. It comes back when you open the same form again.",
      "Press [[/]] to jump to the search box on the page.",
    ],
  },

  today: {
    summary:
      "A doctor's working day on one screen: who is waiting, who is next and what the day looks like.",
    keywords: "my day queue waiting doctor start visit",
    sections: {
      queue: {
        title: "Reading the screen",
        points: [
          "The numbers at the top show the day's appointments, who is waiting, who is done and who did not come.",
          "**Waiting now**: patients who have checked in, each with how many minutes they have been waiting.",
          "**Next patient**: the next appointment on the schedule.",
          "**Today's schedule**: every appointment in time order, with its status.",
        ],
      },
      visit: {
        title: "Starting a visit",
        steps: [
          "The front desk first presses **Check in** for the patient. Until then, the visit cannot start.",
          "Press **Start visit** on the patient's row. The visit page opens.",
          "The visit stays open if you leave the page. Come back with **Continue visit**.",
        ],
        note: {
          tone: "info",
          text: "Only the appointment's own doctor can start the visit. Everyone else opens it read-only.",
        },
      },
      statuses: {
        title: "Appointment statuses",
        points: [
          "**Scheduled**: the appointment is booked and the patient has not arrived yet.",
          "**Checked in**: the patient has arrived and is waiting.",
          "**In progress**: the visit has started.",
          "**Completed**: the visit is closed.",
          "**Cancelled** and **No-show**: if the patient still has not arrived 60 minutes after the appointment ends, the system sets “No-show” by itself.",
        ],
      },
    },
    tips: [
      "This screen updates live: when the front desk checks a patient in, they appear in the waiting list right away.",
    ],
  },

  encounter: {
    summary:
      "Everything you need during a visit is on this page: notes, vital signs, diagnoses, prescriptions, lab tests and the body map.",
    keywords:
      "visit encounter notes complaint examination plan vitals blood pressure pulse diagnosis icd lab body map close",
    sections: {
      notes: {
        title: "Visit notes",
        points: [
          "**Chief complaint**, **Examination findings** and **Treatment plan** save automatically as you type. The “Saved” label confirms it.",
          "**Chief complaint** is required: the visit cannot be closed without it.",
          "For a **Follow-up visit**, pick a preset (1 week, 2 weeks, 1 month, 3 months) or type the number of days.",
        ],
        note: {
          tone: "info",
          text: "The right column shows the reason for the visit, chronic conditions, previous visits and the patient's files.",
        },
      },
      vitals: {
        title: "Vital signs",
        steps: [
          "Press **Record** on the **Vital signs** card.",
          "Type the values you measured; you don't have to fill in every field. BMI is calculated once weight and height are in.",
          "Save. Values outside the normal range are shown with a color, an icon and the words “Outside normal” or “Critical”.",
        ],
        points: [
          "A visit can have several measurements. The card shows the latest one and the change since the previous one.",
          "Both doctors and nurses can record vital signs.",
        ],
      },
      diagnoses: {
        title: "Diagnoses",
        steps: [
          "Type an ICD-10 code or a diagnosis name in the search box and pick it from the list. **You use these often** appears at the top.",
          "The first diagnosis becomes **Primary**. To make another one primary, press **Make primary** next to it.",
          "A category code (e.g. J45) cannot be picked; choose one of its more specific codes.",
        ],
        points: [
          "A diagnosis that is not in the catalog can be added without a code. It stays as free text but cannot be the primary diagnosis.",
          "Move a chronic condition from the right column into the diagnoses with one click: **Add to this visit**.",
        ],
      },
      bodyMap: {
        title: "Body map",
        steps: [
          "Click the spot on the model where the pain, wound or injury is.",
          "Choose the type and severity. For pain, add a 0–10 score too, write a note if needed and press **Save**.",
          "Rotate the model with the mouse. If 3D does not work, switch to the 2D view.",
        ],
        points: [
          "For paired regions (arms, knees and so on) choosing the left or right side is required.",
          "A mark cannot be moved: delete it and add a new one.",
          "All of the patient's body marks are collected under **Medical history** in the profile. Places that keep coming back are marked “Recurring”.",
        ],
      },
      lab: {
        title: "Ordering lab tests",
        steps: [
          "Press **Order tests** on the **Lab tests** card.",
          "Choose the tests and, if useful, write why they are needed.",
          "Choose the priority. **Urgent** orders go to the top of the queue and the nurses get an urgent notification.",
        ],
        points: [
          "You get a notification when a result is ready. An abnormal result comes as an urgent notification.",
          "Results show up on this card even after the visit is closed.",
        ],
      },
      close: {
        title: "Closing the visit",
        steps: [
          "Press **Close visit**. A checklist opens.",
          "Every line of the checklist must be “done”: chief complaint written, primary diagnosis chosen.",
          "Confirm. The visit is closed and the appointment becomes “Completed”.",
        ],
        note: {
          tone: "warning",
          text: "A closed visit cannot be changed. Closing it automatically creates a draft invoice for the accounts team.",
        },
      },
    },
    tips: [
      "Only the visit's doctor can change it. Everyone else sees the page read-only.",
      "The eye button next to a diagnosis shows the organ on a 3D model, which helps when explaining it to the patient.",
    ],
  },

  prescriptions: {
    summary:
      "Picking a medicine from the catalog, writing the dose and handling allergy warnings correctly.",
    keywords: "prescription medicine drug dose frequency allergy warning print cancel",
    sections: {
      write: {
        title: "Writing a prescription",
        steps: [
          "On the visit page, press **Write prescription** on the **Prescriptions** card.",
          "Type the medicine's name or brand and pick it from the list. **You prescribe these often** appears at the top.",
          "For each medicine, fill in the dose, how often to take it (e.g. twice a day) and for how many days.",
          "Press **Save prescription**.",
        ],
        points: [
          "A medicine that is not in the catalog can be added as typed. You then fill in the dose yourself.",
          "The patient's drug allergies are shown at the top of the dialog.",
        ],
      },
      allergy: {
        title: "Allergy warning",
        intro:
          "If the name or the group of a medicine (e.g. penicillins) matches one of the patient's allergies, a warning appears before saving.",
        steps: [
          "Read which allergy it matches and why.",
          "Press **Change the prescription** to choose another medicine.",
          "If you really need to save it, tick **I know the risk and have discussed it with the patient** and press **Save anyway**.",
        ],
        note: {
          tone: "warning",
          text: "Such a prescription is saved with the “Allergy warning confirmed” mark and stays in the history.",
        },
      },
      print: {
        title: "Printing and cancelling",
        points: [
          "Press **Print** next to a prescription. A form with space for the signature and stamp is printed.",
          "Cancel a wrong prescription with **Cancel prescription**. It is not deleted; it stays as “Cancelled”.",
          "The patient's ongoing prescriptions are listed under “Taking now” in **Medical history** in the profile.",
        ],
      },
    },
    tips: [
      "The allergy check uses the allergies recorded in the patient's profile. Add a newly found allergy to the profile first.",
    ],
  },

  labQueue: {
    summary:
      "Your department's lab orders on a board: take the sample, enter the result, and the system sends it to the doctor.",
    keywords: "lab laboratory test sample result queue board nurse report analyser",
    sections: {
      board: {
        title: "The board",
        points: [
          "There are three columns: **Waiting for a sample**, **Waiting for a result** and **Done today**.",
          "Urgent orders sit at the top of each column and are marked “Urgent”.",
          "The board updates live, so there is no need to reload the page. You can switch the department at the top.",
        ],
      },
      collect: {
        title: "Taking a sample",
        steps: [
          "Take the sample from the patient.",
          "Press **Sample taken** on the card. The order moves to the second column.",
        ],
        note: {
          tone: "info",
          text: "If two people change the same card at the same moment, the system notices: the board refreshes and tells you.",
        },
      },
      result: {
        title: "Entering a result",
        steps: [
          "Press **Enter result** on the card.",
          "Type the value of each parameter. The unit and the normal range are shown next to it.",
          "Based on values outside the range, the system suggests “Abnormal”. Check it and change it if needed.",
          "Write a comment for the doctor and press **Save result**.",
        ],
        note: {
          tone: "warning",
          text: "Saving notifies the doctor. An abnormal result is sent as an urgent notification.",
        },
      },
      report: {
        title: "Analyser report",
        points: [
          "In the result dialog, drag in the analyser's PDF or a photo of it.",
          "On a completed order, use **View** to add, replace or remove the report later.",
          "The doctor sees the report on the visit page and under **Documents** in the patient's profile.",
        ],
      },
    },
  },

  patients: {
    summary:
      "Finding a patient, registering a new one and avoiding a second record for the same person.",
    keywords:
      "patient register search mrn fin phone duplicate possible matches deactivate",
    sections: {
      search: {
        title: "Search",
        points: [
          "Always search **before** registering: by name, MRN, FIN or phone.",
          "Press [[/]] to jump to the search box.",
          "Active records are shown by default. Change the status filter to see deactivated ones.",
          "Clicking a row opens the patient's profile.",
        ],
      },
      register: {
        title: "New patient",
        steps: [
          "Press **Register patient** or [[n]].",
          "Fill in the personal and contact details, and add an emergency contact if there is one.",
          "Press **Register**. The MRN is assigned automatically and the profile opens.",
        ],
      },
      duplicates: {
        title: "Avoiding duplicate records",
        intro:
          "Two records for the same patient split their medical history in two. The system prevents this in two ways:",
        points: [
          "As you type the name and date of birth, a **Possible matches** list appears. If your patient is there, press **Open** to go to their record.",
          "A FIN cannot be used twice. If the FIN you type belongs to another record, the form shows that patient and offers **Open this record**.",
        ],
      },
      deactivate: {
        title: "Deactivating",
        points: [
          "A patient record is never deleted; **Deactivate record** archives it.",
          "A deactivated patient cannot be edited or booked. Bring them back with **Reactivate record**.",
        ],
        note: {
          tone: "warning",
          text: "When a record is deactivated, the patient's upcoming appointments are cancelled automatically.",
        },
      },
    },
  },

  patientProfile: {
    summary:
      "Everything about a patient in one place: clinical summary, appointments, medical history, invoices and documents.",
    keywords:
      "profile allergy chronic condition medical history document file upload chart",
    sections: {
      header: {
        title: "Top of the page",
        points: [
          "The top shows who the patient is: name, MRN, age, sex and contact details.",
          "The red **allergy banner** is always visible and cannot be closed. Check it before prescribing.",
          "Switch between sections with the tabs. Which tabs you see depends on your role.",
        ],
      },
      clinical: {
        title: "Allergies and chronic conditions",
        steps: [
          "In the **Clinical summary** tab, press **Add** on the **Allergies** or **Chronic conditions** card.",
          "For an allergy, choose the allergen, its type (drug, food and so on) and its severity. For a condition, type its name and, if you like, its ICD-10 code.",
          "Save. The allergy appears in the banner at once and is used by the prescription check.",
        ],
        note: {
          tone: "info",
          text: "Write the name of a drug allergy precisely: the prescription warning checks both the medicine's name and its group.",
        },
      },
      medical: {
        title: "Medical history",
        points: [
          "All visits with their diagnoses, and the medicines the patient is taking now.",
          "Charts show how vital signs and lab results have changed over time.",
          "The body map shows places marked in earlier visits. Recurring ones are marked separately.",
        ],
      },
      documents: {
        title: "Documents",
        steps: [
          "In the **Documents** tab, drag files onto the upload area or click it to choose them.",
          "Add a description if you like, for example “Referral letter from clinic X”.",
        ],
        points: [
          "Clicking a file opens a preview where you can zoom, rotate and download it.",
          "Lab reports appear here too and can be filtered out.",
          "Files can be uploaded only for active patients.",
        ],
      },
    },
  },

  appointments: {
    summary:
      "Booking a patient into a doctor's free time, working with the calendar, rescheduling and cancelling.",
    keywords:
      "appointment book calendar slot free time doctor reschedule move cancel check in day week list",
    sections: {
      book: {
        title: "Booking an appointment",
        steps: [
          "Press **Book appointment** or [[n]].",
          "Find the patient by name, MRN, FIN or phone.",
          "Choose the department and the doctor, then the day.",
          "Pick one of the free times (morning, afternoon, evening) and the appointment type.",
          "Press **Book**.",
        ],
        points: [
          "You can book at most 90 days ahead.",
          "Some times cannot be picked: they have passed, someone else has taken them, or the patient already has another appointment then.",
        ],
        note: {
          tone: "info",
          text: "If the doctor is on vacation, off or in training that day, the reason is shown. Choose another day or another doctor.",
        },
      },
      views: {
        title: "Views",
        points: [
          "**List**: every appointment, with search and filters.",
          "**Day**: all doctors working that day, side by side.",
          "**Week**: one doctor's seven days. Choose the doctor at the top.",
          "Switch views with [[l]] [[d]] [[w]] and move between days with [[arrowleft]] [[arrowright]]. [[t]] brings you back to today.",
        ],
      },
      calendar: {
        title: "Working with the calendar",
        steps: [
          "Click an empty cell. The booking dialog opens with that doctor and time already chosen.",
          "To move an appointment to another time or doctor, drag it and drop it there.",
          "Check the new time in the dialog that opens and confirm.",
        ],
        points: [
          "Clicking an appointment opens its details.",
          "Turn on **Show cancelled** to see cancelled appointments.",
        ],
      },
      change: {
        title: "Changing and cancelling",
        points: [
          "**Reschedule**: choose a new free time for the same patient. The current time is shown in the dialog.",
          "**Edit**: change the reason, the notes and the appointment type.",
          "**Cancel appointment**: a reason is required. The cancelled appointment stays in the list.",
        ],
        note: {
          tone: "warning",
          text: "A cancellation cannot be undone. Book a new appointment if needed.",
        },
      },
      checkIn: {
        title: "When the patient arrives",
        steps: [
          "Open the appointment when the patient arrives.",
          "Press **Check in**. The patient appears in the waiting list on the doctor's “My day” screen.",
        ],
        note: {
          tone: "info",
          text: "A patient can be checked in only on the day of the appointment.",
        },
      },
      statuses: {
        title: "Statuses",
        points: [
          "**Scheduled** → **Checked in** → **In progress** → **Completed**.",
          "**Cancelled**: someone cancelled the appointment and wrote a reason.",
          "**No-show**: if the patient has still not checked in 60 minutes after the appointment ends, the system sets this status by itself.",
          "Each status has the same color everywhere and is always shown with its name.",
        ],
      },
    },
  },

  invoices: {
    summary:
      "Checking the invoices created from closed visits, issuing them and taking payments.",
    keywords:
      "invoice bill payment cash card transfer split receipt discount issue draft overdue",
    sections: {
      flow: {
        title: "How an invoice moves",
        steps: [
          "The doctor closes the visit and a **Draft** is created automatically: the visit and the ordered lab tests, at price-list prices.",
          "The accountant checks the invoice and issues it. It is frozen and a 14-day payment period starts.",
          "Payments are taken: the invoice becomes **Partly paid**, then **Paid**.",
        ],
        note: {
          tone: "info",
          text: "Invoices past their due date are collected in the **Overdue** tab.",
        },
      },
      draft: {
        title: "Checking a draft",
        points: [
          "In a draft you can add services with **Add a service from the price list**, change quantities, remove lines and add a discount.",
          "The discount cannot exceed the subtotal. A service can appear at most 99 times.",
        ],
      },
      issue: {
        title: "Issuing",
        steps: [
          "Open the invoice and check the lines.",
          "Press **Issue invoice** and confirm the total.",
        ],
        note: {
          tone: "warning",
          text: "An issued invoice cannot be changed. Payments can be taken only after issuing.",
        },
      },
      pay: {
        title: "Taking a payment",
        steps: [
          "On an issued invoice, press **Take payment**.",
          "Type the amount. Less than the balance makes it a partial payment.",
          "Choose the method: cash, card or bank transfer. For card and transfer you can add the slip or transfer number.",
          "Confirm.",
        ],
        points: [
          "When the invoice is paid in full, a receipt is emailed to the patient. You can also print it with **Print receipt**.",
        ],
      },
      split: {
        title: "Split payment",
        intro: "If the patient pays part by card and part in cash:",
        steps: [
          "Turn on **Split payment** in the payment dialog.",
          "Choose the method and amount on each row. Until you change it, the last row takes whatever is left.",
          "Press **Add method** if needed. Up to 3 methods, each one only once.",
          "The **Total** at the bottom must not exceed the balance. Then confirm.",
        ],
      },
      cancel: {
        title: "Cancelling",
        points: [
          "Cancel a wrong invoice with **Cancel invoice**. A reason is required, and the invoice stays in the list as “Cancelled”.",
          "An invoice that has payments cannot be cancelled.",
        ],
      },
    },
  },

  prices: {
    summary:
      "Prices of visits, lab tests and other services. Automatic invoices take their prices from here.",
    keywords: "price service code consultation lab test switch off on azn",
    sections: {
      list: {
        title: "The list",
        points: [
          "Prices are in AZN. You can filter by category and status.",
          "A price marked **Default** (e.g. CONSULT-DEFAULT) is used when a department has no price of its own, and it cannot be switched off.",
          "Departments without their own consultation price are flagged at the top.",
        ],
      },
      edit: {
        title: "Changing a price",
        steps: ["Click the price, type the new amount and confirm."],
        points: [
          "Use **Switch off** to keep a service out of new invoices. Older invoices keep it.",
        ],
        note: {
          tone: "info",
          text: "A new price applies only to new invoices. Existing invoices keep the price they were created with.",
        },
      },
      add: {
        title: "New service",
        steps: [
          "Press **Add service**.",
          "Type the code: capital Latin letters, digits and dashes. Its start sets the category: CONSULT-, FOLLOWUP- and CHECKUP- are visits, LAB- is a lab test, anything else is another service.",
          "Type the name and the price, then save.",
        ],
        note: {
          tone: "warning",
          text: "The code cannot be changed later, because invoices refer to it.",
        },
      },
    },
  },

  staff: {
    summary: "The list of colleagues, inviting new staff and managing accounts.",
    keywords: "staff employee invite role account deactivate department job title doctor",
    sections: {
      directory: {
        title: "The directory",
        points: [
          "Everyone can see colleagues' department, role, job title and contact details.",
          "Clicking a row opens the person's page: work profile, and for doctors the weekly schedule and time off.",
        ],
      },
      invite: {
        title: "Inviting a staff member",
        steps: [
          "Press **Invite staff member** or [[n]].",
          "Type the name, email and role. You can also choose the department and job title.",
          "Press **Send invitation**. The person gets a link valid for 72 hours, and the account becomes active once they set a password.",
        ],
        points: [
          "If the link has expired, choose **Resend invitation** in the row's menu. The old link stops working.",
        ],
      },
      manage: {
        title: "Managing an account",
        points: [
          "**Edit work profile**: department, job title, specialization and license.",
          "**Edit account**: name and role. A new role takes effect within 15 minutes.",
          "**Deactivate account**: blocks sign-in and signs the person out of every device. Their history stays.",
        ],
        note: {
          tone: "info",
          text: "You cannot change your own role or deactivate your own account.",
        },
      },
    },
  },

  schedules: {
    summary:
      "A doctor's weekly working hours and the days they are away. Booking is based on these.",
    keywords: "schedule working hours week vacation sick leave day off training slot",
    sections: {
      week: {
        title: "Weekly schedule",
        steps: [
          "On the staff member's page, press **Edit schedule**.",
          "Choose the start and end time for each day, or make it a **Day off**.",
          "To give every day the same hours, press **Use these hours on every working day**.",
          "Save.",
        ],
        points: [
          "Working hours must divide into whole appointments. A day that does not is shown in red.",
          "The week's totals (working days, hours and number of appointments) are shown separately.",
        ],
      },
      timeOff: {
        title: "Time off",
        steps: [
          "Press **Add time off**.",
          "Choose the type: vacation, sick leave, day off or training.",
          "Choose the first and last day (both included) and save.",
        ],
        points: ["Periods that overlap each other cannot be added."],
        note: {
          tone: "warning",
          text: "No new appointments can be booked on these days. Appointments already booked are not moved automatically, so check and move them yourself.",
        },
      },
    },
  },

  permissions: {
    summary:
      "Managing what each role can do. Once saved, a change applies to everyone right away.",
    keywords: "permission role rights access admin matrix",
    sections: {
      matrix: {
        title: "The table",
        points: [
          "Rows are permissions and columns are roles. Permissions are grouped into sections.",
          "Clicking a cell grants or removes the permission for that role. The switch in a section heading changes the whole section at once.",
          "Use the search to find a permission quickly.",
        ],
      },
      save: {
        title: "Saving",
        steps: [
          "Your changes are first marked as “changed”.",
          "In the bar at the bottom, press **Save changes**, or **Discard** to undo them all.",
        ],
        note: {
          tone: "warning",
          text: "Once saved, the change reaches every user with that role right away: menus and buttons update. If you leave the page without saving, the changes are lost.",
        },
      },
    },
  },
};

export default en;
