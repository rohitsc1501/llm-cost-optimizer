# Customer conversations

## What this file is

On 26 December 2026 I posted seven questions in r/LLMDevs, asking people who pay for LLM API calls to answer them in the thread. Six people answered them: **SrinivasPad**, **hotsausepop**, **Resident-Log-4754**, **egirlmochii**, **ironman_gujju** and **opensoz**, who answered all seven. Resident-Log-4754 then came back three more times: a second, longer answer, a third answering follow-up questions about their own numbers, and a fourth answering the same follow-up questions again, with higher numbers that contradict the third. A seventh person, **fantomkoenig**, replied later with a point about the estimate itself rather than an answer to any of the seven, and that reply has its own section below.

The same seven questions were reposted to r/developersIndia. egirlmochii, ironman_gujju and opensoz replied there, in the repost's comment section; SrinivasPad, hotsausepop and Resident-Log-4754 replied in r/LLMDevs.

These are public Reddit replies, not recorded calls. Nobody was interviewed, nobody was on a call, and nobody was asked for their name, role, company or monthly spend. Everything below is quoted as it was written in the thread and credited by Reddit username. The threads only show relative timestamps ("6m", "8m", "42m"), so this file does not put a clock time on any reply.

Not every question got an answer. Where one went unanswered, this file says so rather than filling the gap.

## The seven questions

Posted as the body of the thread:

1. What do you use the API for, and roughly what does it cost you a month?
2. Which models do you use, and how did you pick them?
3. Do you know which feature or endpoint costs the most? How would you find out today?
4. Have you tried caching, batching, or dropping to a cheaper model? What stopped you?
5. If you saw one number about your spend every week, what would it be?
6. What would make you distrust a savings estimate?
7. Who else has to agree before you change a model or a prompt?

## SrinivasPad

The whole reply, verbatim:

> Practical answers from running agent and eval pipelines:
>
> **Finding the expensive feature:** Tag every LLM call with feature, session_id, and retry_count in your client wrapper. Unlogged retries, tool-call loops, and growing conversation history often drive more spend than single-turn prompts.
>
> ```
> def log_usage(feature, prompt_tok, completion_tok, cached_tok, retries):
>     return {
>         "feature": feature,
>         "billable_in": max(0, prompt_tok - cached_tok),
>         "out": completion_tok,
>         "retries": retries,
>     }
> ```
>
> **Why teams hesitate on smaller models or batching:** Switching models without an automated eval suite risks silent quality regressions, and batching does not fit interactive user flows.
>
> **One weekly metric:** Cost per completed task (including retries and failed runs), broken down by feature.
>
> **What breaks trust in an estimate:** Assuming steady cache hits or ignoring retry loops and multi-turn context growth. Showing a range across low and high cache hit assumptions helps.
>
> **Sign-off:** Usually the engineer owning the feat… plus a tech lead checking regression results.

The word after "feat" is cut off in the screenshot by the comment's expand control; the rest of that line is visible. The code block is reproduced as shown, with the phone's line wrapping removed.

## hotsausepop

One sentence, verbatim:

> for 6, an estimate would be much more useful if it showed savings at different cache hit rates instead of assuming the same hit rate throughout the month.

## Resident-Log-4754, first answer

The whole reply, verbatim:

> For a tomorrow deadline I would keep it dead simple and base it on real calls, not guesses. Grab like 20 representative prompts, run them once, log input tokens, output tokens and retries for each, then cost is just tokens in times input price plus tokens out times output price, times your retry rate. I made the mistake of estimating from average prompt length on paper and was off by a lot because output tokens and retries did most of the damage. A small table with a cheap, mid and expensive scenario per task type will probably impress more than a fancy model with made up inputs. Good luck with the deadline btw.

## Resident-Log-4754, second answer

They posted a second reply that reads as a response to the other answers in the thread. The opening line says "Coming back to your top 3 question", which does not make clear from the screenshot which of the seven it refers to; the answer reads as a method for question 2 and question 6, and this file treats it that way. The whole reply, verbatim, in three paragraphs:

> Coming back to your top 3 question, I would honestly frame it per completed task rather than per model in isolation. A cheap model that needs three attempts and a long context can end up costing more than a pricier one that gets it right first try, and that gap is where my own estimates used to be way off.
>
> The way I would estimate it for each of your three is pretty simple. Take the tokens in and out for one typical attempt, multiply by how many attempts you realistically need including retries and failed runs, then price that total at each model's rates. After that I would add the stuff people forget, like tool calls, background jobs, embeddings, and the extra context that creeps in on multi turn work. In my experience that forgotten layer can add a noticeable chunk on top, sometimes enough to flip which model looks cheapest.
>
> If you show a range instead of one exact number I think people will trust it more too. A best case with no retries and a realistic case with your actual retry rate tells a much truer story than a single price per token ever will.

## Resident-Log-4754, third answer

This one answers follow-up questions put to them in the thread about their own numbers: how many attempts their tasks take, which part of the forgotten layer is biggest, what spread they see between their best case and their realistic case, and what the whole thing costs a month. The screenshot shows the question list above the reply, ending at "4. What does the whole thing cost a month, roughly?" The reply is three paragraphs, verbatim:

> Fair questions, and honestly my numbers are rougher than I would like. Most of my tasks land in one attempt, the messy ones take two or three, so I would guess an average somewhere around one and a half attempts per finished task. I measure it pretty crudely by counting retries and failed runs against the tasks that actually completed, which is exactly the bit a per token price hides.
>
> Of the forgotten layer, context creep is the biggest for me by a long way. Tool calls come second. Embeddings and background jobs are real but small in my setup, maybe a tenth of the bill between them, while a long multi turn thread quietly re-sending its own history can easily be a third or more on a bad day.
>
> The spread between my best case and my realistic case is usually two to three times, and it is almost never the model price doing that. It is the retries plus the context growth. In a normal month the whole thing sits in the low hundreds of dollars for me, and it only spikes when I am running a lot of evals or letting agents loop unattended. If your estimator shows that range honestly instead of one tidy number, I think people will believe it.

They call the numbers rough themselves, and they say why the count is crude. Everything below treats them as one person's estimates, which is what they are.

**What each number changes.** These are the first real figures anyone in the file has given, and they set defaults rather than decoration:

- **Attempts per finished task: about 1.5.** Most tasks take one attempt, the messy ones two or three. That becomes the default attempts input instead of 1, and the definition of the metric comes with it: retries and failed runs counted against the tasks that actually completed. This is the number the cost-per-completed-task framing needed, and it is the piece they say "a per token price hides".
- **The forgotten layer, ranked and sized.** Context creep first, "by a long way", tool calls second, embeddings and background jobs about "a tenth of the bill between them". The default line items take that order, with context growth as the largest single addition rather than a footnote, and embeddings plus background jobs as one small line of roughly 10 percent combined.
- **A long multi-turn thread is the bad case of context creep, and it is big.** Re-sending its own history "can easily be a third or more on a bad day". The model needs a context growth term that can reach a third of the bill on a long thread, not a flat per-call cost.
- **Best case to realistic case: two to three times.** And the cause is named: "It is the retries plus the context growth", and "it is almost never the model price doing that". So the default output is a band about two to three times wide, and the explanation of the band points at retries and context growth rather than model choice.
- **Monthly total: low hundreds of dollars** for a workload of evals and agents. The spike condition is named too: "when I am running a lot of evals or letting agents loop unattended". That gives the example workload a real anchor, and a stated way to move it up.

**These were the defaults until the fourth answer.** The reply below, from the same person, moves the attempts default to a 2 to 4 range, puts retries plus eval or judge calls ahead of context creep in the forgotten layer, and withdraws the monthly figure in favour of a range derived from volume. What survives from this list is the unit, cost per completed task, and the two to three times spread. Read the four bullets above as their first pass, not as the numbers the tool ships with.

## Resident-Log-4754, fourth answer

They answered the same four follow-up questions again, in a later reply in the same thread. The screenshot shows questions 2 to 4 above the reply, the same list the third answer responds to. Question 2 asks which of "tool calls, background jobs, embeddings, context creep" is the biggest part of the forgotten layer and roughly what share of the bill it takes; question 3 asks what spread they see between best case and realistic case; question 4 asks what the whole thing costs a month. Question 1 is only partly visible at the bottom of the screen ("actually take, and how do you measure that"). The reply is four paragraphs, verbatim:

> In my experience most tasks land around 2 to 4 attempts once I count the silent retries, not the 1 clean run I used to budget for. I measure it per completed task, so failed attempts and the rerun that finally works all land in the same bucket.
>
> The biggest forgotten layer for me is retries plus the evaluation or judge calls around them. The checking layer quietly costs like a second workload, and context creep makes every one of those extra calls pricier than the first.
>
> On spread, my realistic case usually lands 2x to 3x the best case. Best case almost never survives contact with real inputs, in my view.
>
> Monthly is harder to give you a number for because it really does swing with volume. I would estimate it from your own task volume times attempts per task times that realistic spread, and budget on the realistic end. If the project still makes sense at that number, the best case is just a pleasant surprise.

### The same person gave different numbers, twice

This is the same username, in the same thread, answering the same four questions, and the answers do not match. The file keeps both rather than picking one or blending them into a middle figure.

| Question | Third answer | Fourth answer |
| --- | --- | --- |
| Attempts per finished task | "somewhere around one and a half attempts per finished task" | "around 2 to 4 attempts once I count the silent retries" |
| Biggest piece of the forgotten layer | "context creep is the biggest for me by a long way", tool calls second, embeddings and background jobs "maybe a tenth of the bill between them" | "retries plus the evaluation or judge calls around them", with the checking layer costing "like a second workload" |
| Best case to realistic case | "two to three times" | "2x to 3x the best case" |
| Monthly cost | "low hundreds of dollars" | no figure, and a method instead: "task volume times attempts per task times that realistic spread" |

Two of the four answers agree: the spread is two to three times in both replies. The other two move in the same direction, upward. Attempts roughly double at the low end of the range and nearly triple at the top, and the biggest hidden cost changes from context creep to retries plus the eval or judge calls around them. The monthly figure is withdrawn altogether.

They do not say the earlier answer was wrong, they do not say they measured again, and the fourth reply reads as a second pass at the same question rather than a correction. So this file cannot say why the numbers moved. What it can say is that one person's estimate of their own spend changed by a factor of two or three between two replies in the same thread, which is the same size as the spread they report between their own best and realistic case.

### Which of the two the defaults follow

The later, higher answer, for three reasons. It is later, so it is the most recent thing they said. It is the more cautious number, and their own advice in that same reply is to "budget on the realistic end". And it fits the warning in their first answer, that output tokens and retries "did most of the damage" to their estimates. The third answer is not deleted or discounted: it stays in the file as what they said earlier, and the 1.5 figure stays visible as the optimistic case. It is just not the default.

### What each number changes

- **Attempts per finished task: a 2 to 4 range, up from 1.5.** Most tasks take "around 2 to 4 attempts once I count the silent retries", against "the 1 clean run I used to budget for". The input defaults to that range instead of a single 1.5, and where the tool needs one number to budget on it takes the top of the range, 4, which follows from their advice to budget on the realistic end. The unit is unchanged, per completed task, with failed attempts and the rerun that works counted in the same bucket. That definition is now the only thing the two answers agree on about attempts, and it is what makes the two figures comparable at all.
- **The forgotten layer leads with retries and eval or judge calls.** "The biggest forgotten layer for me is retries plus the evaluation or judge calls around them." The default line items change order. Retries and the checking calls around them become a first-class line, sized at roughly "a second workload" alongside the work being checked, not a rounding on top of it. Context creep stays, but its role changes: it is what makes "every one of those extra calls pricier than the first", a multiplier on the extra calls rather than the largest single item. Tool calls, embeddings and background jobs stay as lines below that, and the third answer's ranking of them survives as their earlier view.
- **The spread stays at 2x to 3x, and it is the one figure that holds.** Both answers land on two to three times, so the band is the only part of this file with two statements behind it, even though both come from the same person. The fourth answer adds a blunter reason: "Best case almost never survives contact with real inputs, in my view." That is a stronger claim than the third answer's, which put the spread down to retries plus context growth. Here the best case is simply not a case that happens.
- **Monthly cost stops being a number and becomes a formula.** They decline to give a figure, because "it really does swing with volume", and hand over the calculation instead: "your own task volume times attempts per task times that realistic spread", budgeted "on the realistic end". So the monthly output becomes a range computed from the user's own volume, attempts and spread, with the realistic end as the number to plan on and the best case labelled as upside. The low hundreds from the third answer stays in the file as one month that one person reported. It is no longer the default example, and the file should not present it as typical.

**What this does to the file's earlier defaults.** Three of them move. Attempts goes from 1.5 to a 2 to 4 range. The forgotten layer stops being led by context creep and starts with retries plus eval or judge calls, with context creep as the multiplier on them. And the monthly figure stops being a single default and becomes a range derived from volume, attempts and spread. Two defaults do not move: the unit, cost per completed task, and the spread, two to three times.

## egirlmochii

One line, verbatim:

> Caching sounds great until you realize you're the one who keeps changing the prompt

No question number is given. It reads as an answer to question 4, which asks what stopped people from caching.

## ironman_gujju

The whole reply, verbatim:

> Litellm does that ? models.dev has all providers and cost map

The flair under the username reads "AI Engineer - GPT Wrapper Guy" and "Top Contributor". Flair is written by the person using it, so it is not a verified role. The reply is a question and a pointer, not an answer to any of the seven.

## fantomkoenig

One reply, verbatim:

> Reasoning tokens would break my trust first, because a model can burn the whole output limit thinking and return an empty answer. Where do you count those?

This is not an answer to any of the seven questions. It is a point raised about the estimate itself, and it arrived later than the rest: the screenshot I was sent showed it 12 minutes old, where the answers above were minutes old when their screenshots were taken. The question at the end is open. Nobody in the thread has answered where reasoning tokens are counted, and this file has no reply from anyone who did.

**Why it bites, in the API's own terms.** Two documented facts sit under that complaint. The first is billing: OpenAI's reasoning guide says that reasoning tokens, "while not visible via the API", "still occupy space in the model's context window and are billed as output tokens" (https://platform.openai.com/docs/guides/reasoning). The second is the output limit: OpenRouter's reasoning-token documentation states that reasoning tokens are "considered output tokens and charged accordingly", that on most providers the output limit covers reasoning and visible answer together, and that when the limit is small enough that the model spends all of it reasoning, the response comes back with no message item and "the reasoning tokens are still billed" (https://openrouter.ai/docs/guides/best-practices/reasoning-tokens). On Chat Completions that is `finish_reason: "length"` with empty `content`; on the Responses API it is `status: "incomplete"` with `incomplete_details.reason: "max_output_tokens"`. The visible output is empty and the usage line is not.

**What it means for the engine.** Two things, and both are the difference between an estimate and a guess:

- **Reasoning tokens belong inside output cost, at the output price, even though the text is never returned.** An estimator that counts output tokens by measuring the answer it got back will undercount every reasoning model it touches, and it will undercount hardest on the models where the thinking is longest. The count has to come from usage, where the reasoning share is reported separately (`completion_tokens_details.reasoning_tokens` on Chat Completions, `output_tokens_details.reasoning_tokens` on the Responses API), and that share has to be priced at the same rate as the answer. For a model that thinks at length before a one-line reply, the visible answer can be a rounding error on its own bill.
- **A response that exhausts the limit during reasoning is a failure that was paid for, not a cheap success.** Empty content with a non-zero usage line is a shape the engine has to model on purpose: the cost is real, the task is not done, and the same task gets attempted again. In the unit this file uses, that is one attempt spent and another one coming, so it belongs in the attempts and retry numbers rather than being scored as a zero-token run. An engine that reads an empty answer as "no output, no cost" reports a saving exactly where the invoice shows a charge. That is the one failure that ends trust in the estimate rather than denting it, and it is the one they named first.

**What it changes:** The output side of the model gets a second quantity. Output cost is reasoning tokens plus visible output tokens, both at the output price, and the reasoning count comes from usage rather than from the length of the text. The failure case gets its own row: a run that returned nothing but was billed counts as an attempt, is priced at what it burned, and is followed by the retry the user would actually make. The output limit stops being a free parameter too. If the tool ever suggests a max_tokens value as a way to save money, it has to show the point below which that limit starts producing empty billed responses, because under that point a "saving" is a paid failure with a retry behind it.

**This is a disagreement about priority, not a correction of anyone.** The three who named what breaks trust named the assumptions around it: cache hit rates held steady (SrinivasPad, hotsausepop) and a single point estimate where a range belongs (Resident-Log-4754). fantomkoenig puts reasoning tokens ahead of all of that, "first", and gives a reason the others do not: it is not that the estimate is optimistic, it is that the estimate and the invoice disagree about whether the call produced anything at all. Nothing in the thread contradicts the earlier answers and nothing in them covers this, so both stand, side by side.

## opensoz

A small studio that builds AI tools and apps, replying in the r/developersIndia repost. They answer all seven questions, which nobody else in the thread does. The whole reply, verbatim:

> Answering as a small studio that builds AI tools/apps, so our spend is still modest and spiky rather than a steady enterprise bill:
> 1. Mostly generation and summarisation features inside apps. Month to month it varies a lot with testing, which is itself a problem for estimating.
> 2. We pick by task, not by brand: cheapest model that passes a small set of real example inputs for that feature, and only step up where quality visibly drops.
> 3. Not precisely, and that is the gap. Today it means digging through provider dashboards and guessing which feature drove a spike. Per-feature tagging of every call would be the single most useful thing.
> 4. Caching yes for repeated prompts; batching only where the user is not waiting on the result. What stops us dropping to a cheaper model is usually output quality in Hinglish/Indian-context text, not the price difference itself.
> 5. Cost per successful user action, not total spend. Total spend going up can be good news if usage is up; cost per completed task tells you if something is leaking.
> 6. I would distrust an estimate that ignores output tokens, retries, and failed/empty responses, or that assumes a cache hit rate without showing it. Show the assumptions and I will trust the range.
> 7. For us it is a quick internal call, but we still re-run the example set before switching, because a cheaper model that quietly gets worse is more expensive in support time.

They give no figures and they say why: the bill moves with how much testing is being done, so a month is not a stable thing to report. Where their answers overlap the other replies, the per-question mapping below records it. Two things in the reply are worth more than the overlap, and both bear on what the engine measures.

**The denominator is a successful action, not a total.** "Cost per successful user action, not total spend. Total spend going up can be good news if usage is up; cost per completed task tells you if something is leaking." The unit is the same one SrinivasPad asked for, cost per completed task, under a slightly different name, and it comes with the reason SrinivasPad's answer did not give: a total cannot separate growth from waste, so a rising bill is unreadable on its own. That matters for the engine's headline, which should be the ratio with its denominator on screen, not the spend. It also raises a question the file cannot answer: what counts as a successful user action is a product decision per feature, and the tool cannot invent it. A generation feature that returns text the user keeps and a summariser that returns text the user ignores look identical in a usage log and different in this denominator.

**The thing that blocks a downgrade is a language and locale quality floor, not price.** "What stops us dropping to a cheaper model is usually output quality in Hinglish/Indian-context text, not the price difference itself." SrinivasPad named the general risk, silent quality regressions without an eval suite. This is the specific case: mixed Hindi and English written for Indian users, where a cheaper model degrades in a way that a price table and an English benchmark both miss. So a recommendation built on published rates would move this workload down and cost them support time, which is the same shape as Resident-Log-4754's cheap model that needs three attempts: the cheaper option is not cheaper once the work after it is counted. The engine cannot detect a Hinglish quality floor from prices. It has to ask for the example set the person already uses, and treat a downgrade without one as unsafe rather than as a saving.

**How this sits next to fantomkoenig.** opensoz lists "failed/empty responses" among the things that would make them distrust an estimate, which is the same failure fantomkoenig described from the cause side. They are not measuring different things: fantomkoenig names one route into it, a model spending the whole output limit on reasoning, and says where those tokens have to be counted; opensoz names the category and puts it in the denominator, since a response that cost money and produced nothing raises cost per successful action by definition. The two are complementary rather than competing, and opensoz's denominator is the mechanism that makes fantomkoenig's line visible in the one number the product shows. fantomkoenig's question about where those tokens are counted is still unanswered in the thread.

## Mapping the answers onto the seven questions

### 1. What do you use the API for, and roughly what does it cost you a month?

**Answered roughly, with a figure from one person.** Resident-Log-4754's third answer: "In a normal month the whole thing sits in the low hundreds of dollars for me, and it only spikes when I am running a lot of evals or letting agents loop unattended." That puts the workload as evals and agents, which matches SrinivasPad's opening line about "running agent and eval pipelines". Nobody named a product or a company, nobody gave a precise figure, and this is one person's month.

**And answered by a second person, in shape rather than in figures.** opensoz, a studio building AI tools and apps, uses it for "mostly generation and summarisation features inside apps", and on the cost question says only: "Month to month it varies a lot with testing, which is itself a problem for estimating." That is a different workload from Resident-Log-4754's evals and agents, and it fails an estimate in a different way. Not a spike on a heavy week, but a bill that moves with how much testing is being done, which is a number the user controls and rarely records.

**What it changes:** The default example workload stops being my own guess. It is one person's eval and agent pipeline at low hundreds of dollars a month, rising when evals run or agents loop unattended, and that is what the tool's default scenario should show. The honest wording is "a pipeline like this costs someone in the low hundreds a month", not an average across customers, because one month from one person cannot support an average. It also makes the spike a real case rather than an edge: unattended agent loops and eval runs are when the number moves, so the tool needs a way to model a heavy week, not only a normal one.

**What the fourth answer does to that figure.** They decline to give a monthly number the second time, saying it "really does swing with volume", and hand over a calculation instead: "your own task volume times attempts per task times that realistic spread", with the instruction to "budget on the realistic end". So the low hundreds stays in this file as one month that one person reported, and stops being the default example. The default monthly output becomes a range computed from the user's own volume, attempts and spread, and the number to plan on is the realistic end of it. With opensoz in the file, the default workload is two shapes rather than one: a pipeline that spikes on evals and unattended agents, and a product studio whose bill swings with testing. Both should be offered as example cases, and the second should say that it moves for a reason the user controls, since that is the one input they can act on before the month ends.

### 2. Which models do you use, and how did you pick them?

**Answered directly by one person, and from the other direction by another.** SrinivasPad explains why teams hesitate to move down: "Switching models without an automated eval suite risks silent quality regressions".

**And answered directly, as a rule, by opensoz.** "We pick by task, not by brand: cheapest model that passes a small set of real example inputs for that feature, and only step up where quality visibly drops." That turns SrinivasPad's caution into a procedure: a small set of real inputs per feature, and the cheapest model that clears it. The choice is per feature rather than per company, so a single model recommendation for a whole app is the wrong shape for this reply.

**Extended by Resident-Log-4754's second answer.** Their framing: "I would honestly frame it per completed task rather than per model in isolation. A cheap model that needs three attempts and a long context can end up costing more than a pricier one that gets it right first try, and that gap is where my own estimates used to be way off."

**And the attempts side of that comparison now has a number.** Resident-Log-4754's third answer puts their own average at "somewhere around one and a half attempts per finished task", after one attempt for most tasks and two or three for the messy ones.

**And then a different number, from the same person.** The fourth answer puts most tasks at "around 2 to 4 attempts once I count the silent retries", against "the 1 clean run I used to budget for". Both figures are per completed task, so they describe the same measurement and still disagree by roughly double at the low end and nearly triple at the top.

**What it changes:** The attempts input defaults to 1.5 rather than 1, so a straight price comparison does not quietly assume every task succeeds first time. The fourth answer moves that default to a 2 to 4 range, and 1.5 stays in the file as their earlier figure rather than the one to ship with. A cheaper-model recommendation is only half the answer, because the reason people don't switch is quality risk, not price. The output should present a model swap as a price change plus the check that has to pass before it is safe, instead of a bare savings number. And the comparison itself moves off the token price. Two models cannot be ranked by their published rates, because the cheap one may need three attempts over a long context to get the same task done. The screen that ranks models has to rank them on cost per completed task, with attempts and context length as inputs, and a per-token price table on its own is the wrong thing to show. The selection rule also has a shape now, from opensoz: cheapest model per feature that passes that feature's example set, stepping up only where quality visibly drops. That is a different screen from a global model picker, and it is the one the rest of this file keeps pointing at.

### 3. Do you know which feature or endpoint costs the most? How would you find out today?

**Answered by SrinivasPad.** Tag every call "with feature, session_id, and retry_count in your client wrapper", because "Unlogged retries, tool-call loops, and growing conversation history often drive more spend than single-turn prompts". In the snippet, billable input is `max(0, prompt_tok - cached_tok)`, so cached tokens come off the bill rather than being counted at full price.

**Corroborated, and named as the main gap, by opensoz.** "Not precisely, and that is the gap. Today it means digging through provider dashboards and guessing which feature drove a spike. Per-feature tagging of every call would be the single most useful thing." Same diagnosis as SrinivasPad, from a different kind of shop, and the plainest statement in the file about what to build first: the tagging, before the estimate.

**Also answered, by pointing at tools that already exist.** ironman_gujju: "Litellm does that ? models.dev has all providers and cost map". The short version of what a reader will hear in that: spend tracking and a price map are already shipped by someone else. That objection gets its own section below, because it is the one that bears on whether this should exist.

**And the line items get longer.** Resident-Log-4754's second answer names what a token-only formula leaves out: "tool calls, background jobs, embeddings, and the extra context that creeps in on multi turn work", a layer that "can add a noticeable chunk on top, sometimes enough to flip which model looks cheapest."

**The third answer puts sizes on those line items.** Resident-Log-4754's third answer ranks it: "context creep is the biggest for me by a long way. Tool calls come second. Embeddings and background jobs are real but small in my setup, maybe a tenth of the bill between them, while a long multi turn thread quietly re-sending its own history can easily be a third or more on a bad day."

**And then a different ranking, which puts something outside the question first.** The fourth answer names a piece of the layer that question 2's own list does not contain: "The biggest forgotten layer for me is retries plus the evaluation or judge calls around them. The checking layer quietly costs like a second workload, and context creep makes every one of those extra calls pricier than the first." Retries and the eval or judge calls come first, and context creep is described as what makes each extra call dearer rather than as the largest item by itself.

**What it changes:** Context growth is the first line item to model, ahead of tool calls, and embeddings plus background jobs are one line of about a tenth of the bill between them. A long multi-turn thread gets its own case, at a third or more on a bad day. Spend has to be attributable to a feature, not just to a model. Retries, tool-call loops and growing conversation history are first-class cost drivers in the engine, not a flat multiplier, and cached tokens are subtracted from billable input. Tool calls, background jobs, embeddings and multi-turn context creep become their own line items too, since they can change which model comes out cheapest. The intake should also accept the shape of a per-call log like the one above, since that is what people actually have. The fourth answer changes the top of that order: retries and the evaluation or judge calls around them become the first line item, with the checking layer costed as roughly a second workload alongside the one being checked, and context creep becomes a multiplier on the extra calls rather than the largest single item. Tool calls, embeddings and background jobs stay as lines below the retry and checking layer. opensoz's answer moves the tagging from a feature of the intake to the first thing the product has to do, because two people in the file now describe the same missing piece from different shops, and one of them calls it the single most useful thing.

### 4. Have you tried caching, batching, or dropping to a cheaper model? What stopped you?

**Answered by SrinivasPad, for two of the three.** Smaller models stall on the eval-suite risk above, and "batching does not fit interactive user flows".

**Answered by egirlmochii, for caching.** "Caching sounds great until you realize you're the one who keeps changing the prompt". The reason caching doesn't happen, in their telling, is that the prompt is still being edited, so the cached prefix keeps changing under it.

**Partly agreed with, partly contradicted, by opensoz.** "Caching yes for repeated prompts; batching only where the user is not waiting on the result." On batching that is the same gate SrinivasPad named, applied rather than refused. On caching it is the opposite experience from egirlmochii's: caching does happen where the same prompt goes out repeatedly, so the two are describing different workloads rather than disagreeing about how caching works. And the reason a cheaper model does not happen is named plainly: "What stops us dropping to a cheaper model is usually output quality in Hinglish/Indian-context text, not the price difference itself."

**What it changes:** Batch savings can't be offered as available to everyone. The engine should gate batching on whether the workload is interactive or offline, and say so on screen, or it will promise savings the user cannot take. Cache savings carry a second gate: they depend on the prompt standing still, and a workload under active prompt work cannot take them. The intake has to ask whether the prompt is stable or still being iterated, and caching cannot be shown as a saving for a workload that is still moving. This is the same failure SrinivasPad and hotsausepop named as breaking trust, assuming steady cache hits, stated as the practical reason people don't cache at all. opensoz's answer stops caching being treated as unavailable in general: it is available where the prompt repeats, which is a question the intake can ask. And the quality gate has a concrete case now, Hinglish and Indian-context text, where a cheaper model is worse in a way that no price table shows.

### 5. If you saw one number about your spend every week, what would it be?

**Answered by SrinivasPad:** "Cost per completed task (including retries and failed runs), broken down by feature."

**And the same unit from a different angle, by opensoz.** "Cost per successful user action, not total spend. Total spend going up can be good news if usage is up; cost per completed task tells you if something is leaking." Same denominator as SrinivasPad's, a different name for it, and a reason the first answer did not give: a total on its own cannot tell growth from waste.

**What it changes:** The headline metric is cost per completed task, not cost per call or per token. That means retries and failed runs belong in the denominator, and the one number comes with a per-feature split underneath it. The denominator should also be visible next to the number rather than assumed, because opensoz is right that the same spend reads as growth or as leakage depending on which way usage moved, and the tool should not leave that reading to the reader.

### 6. What would make you distrust a savings estimate?

**Answered by SrinivasPad and hotsausepop, and they agree.** SrinivasPad: "Assuming steady cache hits or ignoring retry loops and multi-turn context growth. Showing a range across low and high cache hit assumptions helps." hotsausepop, answering the same question: an estimate "would be much more useful if it showed savings at different cache hit rates instead of assuming the same hit rate throughout the month."

**Added by Resident-Log-4754:** "If you show a range instead of one exact number I think people will trust it more too. A best case with no retries and a realistic case with your actual retry rate tells a much truer story than a single price per token ever will."

**And the range gets a width and a cause, from the same third answer.** "The spread between my best case and my realistic case is usually two to three times, and it is almost never the model price doing that. It is the retries plus the context growth."

**And the fourth answer keeps the width and gives a blunter cause.** "On spread, my realistic case usually lands 2x to 3x the best case. Best case almost never survives contact with real inputs, in my view." The two to three times band is the one figure both of their answers give, which makes it the firmest number in the file, and the reason here is simpler than the third answer's: the best case is not a case that happens.

**And a trust-breaker raised separately, which is not an answer to this question.** fantomkoenig, replying later: "Reasoning tokens would break my trust first, because a model can burn the whole output limit thinking and return an empty answer." It is recorded as a point about the estimate rather than as another answer to question 6, because it names a different failure from the ones above. The three answers here are about an estimate that is too optimistic. This one is about an estimate that disagrees with the invoice on whether a call produced anything, and it has its own section above.

**And the same failure class, named from the other end, by opensoz.** "I would distrust an estimate that ignores output tokens, retries, and failed/empty responses, or that assumes a cache hit rate without showing it. Show the assumptions and I will trust the range." The cache-hit half agrees with SrinivasPad and hotsausepop. The output-token and failed/empty half agrees with fantomkoenig without naming reasoning as the cause: opensoz gives the category, fantomkoenig gives one way into it. They are not measuring different things, they are describing one thing at two levels, and opensoz's last sentence is the same remedy the rest of the file keeps asking for.

**What it changes:** The default spread is two to three times, and its stated cause is retries plus context growth, not model choice. Cache hit rate cannot be a single number in the input or the output. It becomes a low and high assumption, and the estimate is reported as a range across them. Retry rate and multi-turn context growth sit in the model too, since both were named as what breaks trust. The range now has a second axis: cache hit rate on one side, retry rate on the other, and the retry rate is the one the person doing the work can actually measure. A single figure is the thing to avoid; the minimum honest output is two numbers, a best case with no retries and a realistic case at the retry rate they see. That also narrows Resident-Log-4754's own earlier suggestion of a cheap, mid and expensive table: the later answer anchors the spread on the measured retry rate rather than three picked scenarios. That width is the one figure the third and fourth answers agree on, so it is the safest default in the file even though both statements come from the same person.

### 7. Who else has to agree before you change a model or a prompt?

**Answered by SrinivasPad:** "Usually the engineer owning the feat… plus a tech lead checking regression results."

**And answered differently, by a smaller shop.** opensoz: "For us it is a quick internal call, but we still re-run the example set before switching, because a cheaper model that quietly gets worse is more expensive in support time." One person's call rather than two, and the gate is a procedure rather than a second signature: the example set from question 2 gets re-run. The cost of getting it wrong is named too, and it is support time, which no estimate in this file counts.

**What it changes:** Sign-off is two people in one shop and one person in another, and the second case still has a gate, just not a human one: the example set gets re-run before the switch. A savings proposal should be exportable as something one person can act on: what changes, what it saves, what was checked for quality, and the example set that was re-run. Support time belongs in the cost of a bad switch as well, even if the engine can only label it rather than price it.

## The method point, which sits across questions 2, 3 and 6

Resident-Log-4754 answered the estimate itself rather than one question. Base it "on real calls, not guesses": about twenty representative prompts, run once, with input tokens, output tokens and retries logged for each. The arithmetic they give is "tokens in times input price plus tokens out times output price, times your retry rate". They also report getting this wrong the obvious way: "I made the mistake of estimating from average prompt length on paper and was off by a lot because output tokens and retries did most of the damage."

Their recommendation for the deliverable is a "small table with a cheap, mid and expensive scenario per task type", which they say "will probably impress more than a fancy model with made up inputs".

Their second answer turns that into a procedure. "Take the tokens in and out for one typical attempt, multiply by how many attempts you realistically need including retries and failed runs, then price that total at each model's rates." Then add the forgotten layer on top: "tool calls, background jobs, embeddings, and the extra context that creeps in on multi turn work". Then report it as a range rather than a point.

**What it changes:** Two things. Output tokens and retries get treated as the likely sources of error, not prompt length. And the result is presented as three scenarios per task type, cheap, mid and expensive, rather than one blended number. The engine can also be checked against a hand-worked table like theirs before it is trusted.

The second answer adds to that. The unit of comparison is a completed task, so attempts, tool calls, background jobs, embeddings and context creep all enter the arithmetic before any model is called cheaper. And the spread is anchored on the retry rate, at minimum a best case with no retries and a realistic case at the rate the person measures, which is a narrower and more concrete range than three picked scenarios.

The third answer supplies the measurement and the numbers behind that. For attempts: "I measure it pretty crudely by counting retries and failed runs against the tasks that actually completed." The figures: about 1.5 attempts per finished task, a two to three times spread between best and realistic case, and the spread put down to "the retries plus the context growth" rather than model price.

**What it changes:** The hand-worked table the engine gets checked against now has plausible inputs, 1.5 attempts and a 2x to 3x band, and the retry rate stops being a blank field. They flag the limits themselves, calling the numbers rough and the count crude, so the right way to carry them is as one person's estimates to check against rather than measured constants.

**And the fourth answer revises two of those figures while keeping the procedure.** Attempts go up to "around 2 to 4", the monthly figure is withdrawn, and the spread stays where it was. The procedure stands as they described it, and the numbers the hand-worked table gets checked against move: run it at 2 to 4 attempts, keep the 1.5 case as the optimistic one, and derive the monthly total from volume rather than comparing it to the low hundreds.

## The objection a reader will raise: LiteLLM and models.dev

ironman_gujju's whole reply points at two existing things instead of answering a question. Both are real, and both cover part of what this file assumes has to be built.

- **LiteLLM** is an open-source proxy and SDK. Its documentation says it tracks spend "for keys, users, and teams across 100+ LLMs", automatically, pricing each request against a model cost map (https://docs.litellm.ai/docs/proxy/cost_tracking).
- **models.dev** describes itself as "an open-source database of AI models", with providers, context limits and prices for each model in one table (https://models.dev).

So a reader will say the price map already exists and the spend tracking already exists, and a tool that only shows what a model costs per token, or what a key has spent this month, is not new. That is a fair reading, and this file does not argue with it.

opensoz adds a data point to that gap. The method they use today is "digging through provider dashboards and guessing which feature drove a spike", and what they say they want instead is "per-feature tagging of every call". A dashboard reports the bill after the fact. The tagging is what would make a per-feature estimate possible in the first place, and neither LiteLLM nor models.dev is described as doing it.

**What it changes:** The pitch cannot rest on a cost map or on spend tracking. Neither of those two is described as estimating cost per completed task from a measured retry rate, with a best case and a realistic case, which is what the rest of this thread keeps asking for. Whether that gap is wide enough to be worth building is a question for a real call, and this thread does not settle it.

## What this file is not

- Seven people and ten replies, in one thread on r/LLMDevs and its repost to r/developersIndia. Nine of the ten are answers to the seven questions; the tenth, fantomkoenig's, is a point about the estimate instead. Two of the seven are a single line and a one-line pointer at two tools, one raises a single point about reasoning tokens, and only one person puts any figures on their spend, so the thread is thinner than a count of seven suggests. That is not a customer base, and it is not a substitute for the calls the brief asks for.
- No calls, no DMs, no interviews, no names, roles or companies. The one monthly figure is a person's rough guess at their own spend, and the one flair shown is self-written.
- The only figures in the file come from one person, and that person gave two different sets of them in the same thread, with no explanation of what changed between the replies. Both sets are here, the disagreement is stated rather than averaged, and the later and higher set is used as the default because it is the more cautious budget.
- Question 1 is answered by two people and only one of them puts a figure on it. Question 2 is answered directly by one person and from the other direction by the rest.
- The screenshot of the third answer shows a collapsed "1 more reply" under it, so the thread holds at least one further reply that this file does not have. The fourth answer here may be that reply, and the file cannot confirm it either way.
- Nothing here is paraphrased into a stronger claim than the person made. Where a quote is incomplete because the screenshot cut it off, the file says so.

## Still open, for a real call

- What a second person spends a month, and on what. One person has given a rough figure, low hundreds of dollars. opensoz gives a shape instead of a number, spend that is "modest and spiky" and moves with testing, and says the variability is why they will not give one. Neither can say whether their month is typical, unusually small or unusually large.
- Which models they use now and what they last switched away from.
- Whether anyone would pay for this, which no one was asked.
- Whether about 1.5 attempts per finished task and a two to three times spread hold for anyone else. Every default the third answer sets rests on one person's crude count.
- Why Resident-Log-4754's own numbers moved between two replies in the same thread: 1.5 attempts to a 2 to 4 range, context creep to retries plus eval or judge calls as the biggest hidden cost, and a low hundreds monthly figure to no figure at all. Only they can say whether the fourth answer is a correction, a different workload, or a different way of counting the same work.
- Whether LiteLLM plus models.dev already covers enough that a separate estimate is not worth building, which ironman_gujju raised and nobody answered.
- Where reasoning tokens are counted, which fantomkoenig asked and nobody answered in the thread. The answer given in that section comes from provider documentation, not from anyone who replied, and it is the one place in this file where the analysis rests on a vendor's docs rather than on what a person said.
- Whether per-feature tagging really is the thing worth building first. opensoz calls it "the single most useful thing" and SrinivasPad recommends tagging every call, which is two people saying it from different shops, but two is not a market and neither was asked what they would pay for it.
- Whether anyone in the thread runs a reasoning model at all. Nobody said they did, so how much of their spend this touches is unknown. It matters for the defaults: a workload on reasoning models can carry a large billed line that produces no visible text, and a workload on non-reasoning models carries none.
