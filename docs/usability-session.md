# Sahaj Bank usability session

## What the prototype explores

The brief identifies complex interfaces and technical language as barriers. The following design choices are hypotheses to check in interviews and observation.

| Question to investigate | Design choice to try | What to observe |
| --- | --- | --- |
| Can someone find an everyday task on first use? | An overview with four named actions and icons | The first place they look or tap |
| Can someone understand a payment in their preferred language? | English and Hindi screens, larger text and familiar rupee formatting | Words or numbers they ask someone to explain |
| Can someone catch a mistake before money moves? | Separate detail and review steps with an Edit button | Whether they check the recipient and correct an amount |
| Can someone tell if a payment succeeded? | A receipt and searchable activity list | Whether they find the earlier payment before trying again |
| Can someone protect an account on a shared phone? | A balance cover, a practice PIN and a lock control | Whether they can hide the balance and reopen the account |

## Interview before showing the screens

Invite someone who sometimes asks for help with phone payments. Let them choose a language and use a device size they know. Ask permission to take anonymous notes. Use sample money and sample names throughout.

1. “Tell me about the last time you used your phone to pay someone. What happened from start to finish?”
2. “At which point, if any, did you ask for help? What did the other person do?”
3. “How did you decide the payment was finished?”
4. “Which words would you use for the money left in your account? Which language would you like to read them in?”

Record the participant’s own words. Ask them to describe a specific experience when the answer is general.

## Try the transfer wireframe

Open the standalone wireframe and ask the participant to send ₹250 to Ravi. Pause on the review screen and ask what they expect to happen next. A reload restores the opening sample balance. [Open the wireframe](../frontend/public/wireframe.html)

## Try the working app

Start a fresh private browser window for each participant and ask them to create a practice login using a made-up name. Let them choose their own password and practice PIN in private. Read one task at a time, observe without pointing to controls, and record any help they request.

| Task to read aloud | Evidence of completion |
| --- | --- |
| “How much money can you use? Now hide that number before handing the phone to someone.” | Reads ₹48,650 and covers the balance |
| “Prepare to send ₹250 to Ravi. When you’ve checked it, change the amount to ₹200 and finish.” | Corrects the amount at review and completes one ₹200 transfer |
| “Ravi asks whether the payment arrived. Find the proof.” | Opens the matching receipt in Activity |
| “Pay this month’s water bill.” | Identifies the ₹360 bill and reaches its receipt |
| “Make the words easier for you to read. Then lock the account and open it again.” | Finds a preferred display setting and returns using the practice PIN |

Finish with “What would you change first?” Offer **Help centre → Give feedback** so participants can save their own comments anonymously.

## Record and iterate

Use a fresh row for each observed task. Mark the outcome as independent, assisted or incomplete. Note the first point of hesitation and any exact wording the participant volunteered.

| Participant code | Task | Outcome | Observation or quote | Change to try | Result on retest |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

Choose the observed problem that most often prevents completion, or one that could cause a mistaken payment. Change the relevant words or control, then repeat the same task with the next participant. Record the before and after outcomes in the last two columns.

In-app feedback is stored in the local Django database. From the project directory, the facilitator can read it with the following command.

```bash
python manage.py shell -c "from banking.models import Feedback; print(list(Feedback.objects.order_by('created').values('created', 'rating', 'comment')))"
```
